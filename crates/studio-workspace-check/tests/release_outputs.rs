//! FR-019, SC-007 (Studio #27): a plain `cargo build --release` builds the default members only, and they ship
//! exactly the dashboard server's product binary. The desktop binary is built by the `desktop` gate and
//! `tauri build`; the stub, the fake service and the test binaries never reach a release directory.
//!
//! The crate has no dependencies, so the `cargo metadata` JSON is read with the small parser below.

use std::collections::BTreeMap;
use std::collections::BTreeSet;
use std::process::Command;

/// The default members, as paths relative to the workspace root.
const DEFAULT_MEMBERS: [&str; 2] = ["apps/dashboard/server", "crates/studio-core"];

/// The `bin` targets the default members may have, as (package, target) pairs: the dashboard server only.
const RELEASE_BINS: [(&str, &str); 1] = [("studio-dashboard", "studio-dashboard")];

/// A JSON value, enough for `cargo metadata`.
#[derive(Debug, Clone, PartialEq)]
enum Json {
    Null,
    Bool(bool),
    Num(String),
    Str(String),
    Arr(Vec<Json>),
    Obj(BTreeMap<String, Json>),
}

impl Json {
    fn get(&self, key: &str) -> &Json {
        match self {
            Json::Obj(map) => map.get(key).unwrap_or_else(|| panic!("key {key} present")),
            other => panic!("expected an object holding {key}, got {other:?}"),
        }
    }

    fn str(&self) -> &str {
        match self {
            Json::Str(s) => s,
            other => panic!("expected a string, got {other:?}"),
        }
    }

    fn arr(&self) -> &[Json] {
        match self {
            Json::Arr(items) => items,
            other => panic!("expected an array, got {other:?}"),
        }
    }
}

struct Parser<'a> {
    bytes: &'a [u8],
    at: usize,
}

impl Parser<'_> {
    fn parse(text: &str) -> Json {
        let mut p = Parser {
            bytes: text.as_bytes(),
            at: 0,
        };
        let value = p.value();
        p.ws();
        assert_eq!(p.at, p.bytes.len(), "trailing data after the JSON value");
        value
    }

    fn ws(&mut self) {
        while self.at < self.bytes.len() && self.bytes[self.at].is_ascii_whitespace() {
            self.at += 1;
        }
    }

    fn peek(&mut self) -> u8 {
        self.ws();
        *self.bytes.get(self.at).expect("JSON value continues")
    }

    fn expect(&mut self, b: u8) {
        assert_eq!(self.peek(), b, "JSON byte at {}", self.at);
        self.at += 1;
    }

    fn literal(&mut self, word: &str, value: Json) -> Json {
        assert!(
            self.bytes[self.at..].starts_with(word.as_bytes()),
            "JSON literal {word} at {}",
            self.at
        );
        self.at += word.len();
        value
    }

    fn value(&mut self) -> Json {
        match self.peek() {
            b'{' => self.object(),
            b'[' => self.array(),
            b'"' => Json::Str(self.string()),
            b't' => self.literal("true", Json::Bool(true)),
            b'f' => self.literal("false", Json::Bool(false)),
            b'n' => self.literal("null", Json::Null),
            _ => self.number(),
        }
    }

    fn object(&mut self) -> Json {
        self.expect(b'{');
        let mut map = BTreeMap::new();
        if self.peek() == b'}' {
            self.at += 1;
            return Json::Obj(map);
        }
        loop {
            self.ws();
            let key = self.string();
            self.expect(b':');
            let value = self.value();
            map.insert(key, value);
            match self.peek() {
                b',' => self.at += 1,
                b'}' => {
                    self.at += 1;
                    return Json::Obj(map);
                }
                other => panic!("unexpected byte {other} in a JSON object at {}", self.at),
            }
        }
    }

    fn array(&mut self) -> Json {
        self.expect(b'[');
        let mut items = Vec::new();
        if self.peek() == b']' {
            self.at += 1;
            return Json::Arr(items);
        }
        loop {
            items.push(self.value());
            match self.peek() {
                b',' => self.at += 1,
                b']' => {
                    self.at += 1;
                    return Json::Arr(items);
                }
                other => panic!("unexpected byte {other} in a JSON array at {}", self.at),
            }
        }
    }

    fn string(&mut self) -> String {
        self.expect(b'"');
        let mut out = String::new();
        loop {
            let rest = std::str::from_utf8(&self.bytes[self.at..]).expect("JSON is UTF-8");
            let mut chars = rest.chars();
            let c = chars.next().expect("JSON string closes");
            self.at += c.len_utf8();
            match c {
                '"' => return out,
                '\\' => {
                    let e = self.bytes[self.at];
                    self.at += 1;
                    match e {
                        b'"' => out.push('"'),
                        b'\\' => out.push('\\'),
                        b'/' => out.push('/'),
                        b'b' => out.push('\u{8}'),
                        b'f' => out.push('\u{c}'),
                        b'n' => out.push('\n'),
                        b'r' => out.push('\r'),
                        b't' => out.push('\t'),
                        b'u' => {
                            let hex = std::str::from_utf8(&self.bytes[self.at..self.at + 4])
                                .expect("JSON \\u escape is ASCII");
                            self.at += 4;
                            let code =
                                u32::from_str_radix(hex, 16).expect("JSON \\u escape is hex");
                            out.push(char::from_u32(code).unwrap_or('\u{fffd}'));
                        }
                        other => panic!("unknown JSON escape {other}"),
                    }
                }
                c => out.push(c),
            }
        }
    }

    fn number(&mut self) -> Json {
        let start = self.at;
        while self.at < self.bytes.len()
            && matches!(
                self.bytes[self.at],
                b'-' | b'+' | b'.' | b'e' | b'E' | b'0'..=b'9'
            )
        {
            self.at += 1;
        }
        assert!(self.at > start, "JSON value at {start}");
        Json::Num(String::from_utf8_lossy(&self.bytes[start..self.at]).into_owned())
    }
}

/// `cargo metadata --frozen --no-deps` for this workspace, run from the workspace root as a plain
/// `cargo build --release` is (inside a member directory cargo would default to that member), parsed. The cargo is
/// `CARGO` (set by `cargo test`), else the one on `PATH`.
fn metadata() -> Json {
    let cargo = std::env::var_os("CARGO").unwrap_or_else(|| "cargo".into());
    let out = Command::new(cargo)
        .args(["metadata", "--frozen", "--no-deps", "--format-version", "1"])
        .current_dir(concat!(env!("CARGO_MANIFEST_DIR"), "/../.."))
        .output()
        .expect("cargo metadata runs");
    assert!(
        out.status.success(),
        "cargo metadata failed: {}",
        String::from_utf8_lossy(&out.stderr)
    );
    Parser::parse(&String::from_utf8(out.stdout).expect("cargo metadata prints UTF-8"))
}

/// `path` with `/` separators.
fn slashes(path: &str) -> String {
    path.replace('\\', "/")
}

/// The default members' package objects.
fn default_packages(json: &Json) -> Vec<&Json> {
    let ids: Vec<&str> = json
        .get("workspace_default_members")
        .arr()
        .iter()
        .map(Json::str)
        .collect();
    ids.iter()
        .map(|id| {
            json.get("packages")
                .arr()
                .iter()
                .find(|p| p.get("id").str() == *id)
                .unwrap_or_else(|| panic!("package with id {id} present"))
        })
        .collect()
}

/// The directory of a package's manifest, relative to the workspace root, with `/` separators.
fn package_dir(json: &Json, package: &Json) -> String {
    let root = slashes(json.get("workspace_root").str());
    let manifest = slashes(package.get("manifest_path").str());
    let rel = manifest
        .strip_prefix(&format!("{root}/"))
        .unwrap_or_else(|| panic!("{manifest} lies under the workspace root"));
    rel.strip_suffix("/Cargo.toml")
        .unwrap_or_else(|| panic!("{rel} is a Cargo.toml"))
        .to_string()
}

#[test]
fn default_members_are_exactly_the_core_and_the_dashboard_server() {
    let json = metadata();
    let dirs: BTreeSet<String> = default_packages(&json)
        .into_iter()
        .map(|p| package_dir(&json, p))
        .collect();
    let expected: BTreeSet<String> = DEFAULT_MEMBERS.iter().map(|s| s.to_string()).collect();
    assert_eq!(dirs, expected, "workspace_default_members");
}

#[test]
fn the_desktop_host_is_not_a_default_member() {
    let json = metadata();
    let names: Vec<&str> = default_packages(&json)
        .into_iter()
        .map(|p| p.get("name").str())
        .collect();
    assert!(
        !names.contains(&"studio-desktop"),
        "studio-desktop is a default member: {names:?}"
    );
}

#[test]
fn default_members_build_only_the_dashboard_server_binary() {
    let json = metadata();
    let mut bins = BTreeSet::new();
    for package in default_packages(&json) {
        let name = package.get("name").str();
        for target in package.get("targets").arr() {
            if target.get("kind").arr().iter().any(|k| k.str() == "bin") {
                bins.insert((name.to_string(), target.get("name").str().to_string()));
            }
        }
    }
    let expected: BTreeSet<(String, String)> = RELEASE_BINS
        .iter()
        .map(|(p, t)| (p.to_string(), t.to_string()))
        .collect();
    assert_eq!(bins, expected, "bin targets of the default members");
}
