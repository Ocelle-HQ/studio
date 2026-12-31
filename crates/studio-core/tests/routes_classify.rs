//! FR-001, SC-007 (Studio #31 "route matcher"): `classify` names a read operation, the stream or no match, from the
//! one embedded route table, and every target the pass-through refuses is no match (SPEC-3-01, research R1).

mod common;

use common::*;
use hyper::http::HeaderValue;
use studio_core::client::{ContractClient, TransportFailure};
use studio_core::endpoint::ServiceEndpoint;
use studio_core::routes::{all_operations, RouteEntry, RouteKind};
use studio_core::sse::StreamScope;
use studio_core::{classify, ReadRequest, RouteMatch};

const SSE: &str = "text/event-stream";

fn read(operation_id: &'static str) -> RouteMatch {
    RouteMatch::Read { operation_id }
}

/// The `{name}` placeholders of a template, in order.
fn placeholders(template: &str) -> Vec<&str> {
    template
        .split('/')
        .filter_map(|s| s.strip_prefix('{').and_then(|s| s.strip_suffix('}')))
        .collect()
}

fn segments(template: &str) -> Vec<&str> {
    template.split('/').skip(1).collect()
}

fn is_placeholder(segment: &str) -> bool {
    segment.starts_with('{') && segment.ends_with('}')
}

/// A loopback endpoint on which nothing listens: the port was bound and released.
fn closed_endpoint() -> ServiceEndpoint {
    let listener = std::net::TcpListener::bind(("127.0.0.1", 0)).expect("bind a probe port");
    let port = listener.local_addr().expect("probe address").port();
    drop(listener);
    ServiceEndpoint::try_from(std::net::SocketAddr::from(([127, 0, 0, 1], port)))
        .expect("a non-zero port")
}

async fn forward(target: &str) -> Result<u16, TransportFailure> {
    let client = ContractClient::new(closed_endpoint(), &test_timings());
    within(
        "forward",
        client.forward(target, HeaderValue::from_static("application/json")),
    )
    .await
    .map(|response| response.status().as_u16())
}

#[test]
fn the_table_holds_nine_reads_and_one_stream() {
    let entries: Vec<&RouteEntry> = all_operations().collect();
    assert_eq!(entries.len(), 10, "every entry of the embedded table");
    assert_eq!(
        entries.iter().filter(|e| e.kind == RouteKind::Read).count(),
        9
    );
    let streams: Vec<&str> = entries
        .iter()
        .filter(|e| e.kind == RouteKind::Stream)
        .map(|e| e.operation_id.as_str())
        .collect();
    assert_eq!(streams, ["streamEvents"]);
}

#[test]
fn no_two_templates_match_one_path() {
    let entries: Vec<&RouteEntry> = all_operations().collect();
    assert_eq!(entries.len(), 10);
    let mut pairs = 0;
    for (i, a) in entries.iter().enumerate() {
        for b in &entries[i + 1..] {
            let (sa, sb) = (segments(&a.path_template), segments(&b.path_template));
            // Two templates overlap when one path fits both: the same segment count, and at every position equal
            // literals or a placeholder on either side.
            let overlap = sa.len() == sb.len()
                && sa
                    .iter()
                    .zip(&sb)
                    .all(|(x, y)| x == y || is_placeholder(x) || is_placeholder(y));
            assert!(
                !overlap,
                "{} and {} match one path",
                a.path_template, b.path_template
            );
            pairs += 1;
        }
    }
    assert_eq!(pairs, 45);
}

#[test]
fn every_built_read_target_classifies_as_its_operation() {
    let values = ["M1", "01JZAB3C4D5E6F7G8H9JKMNPQR", "a b%é~-_.", "a.b..c"];
    let queries: [&[(&str, &str)]; 3] = [
        &[],
        &[("x", "1")],
        &[("path", "a b/c"), ("z k", "1&2=3"), ("path", "../x;y\\z")],
    ];
    let mut checked = 0;
    for entry in all_operations().filter(|e| e.kind == RouteKind::Read) {
        let names = placeholders(&entry.path_template);
        for value in values {
            let path: Vec<(&str, &str)> = names.iter().map(|n| (*n, value)).collect();
            for query in queries {
                let target = ReadRequest {
                    operation_id: &entry.operation_id,
                    path: &path,
                    query,
                }
                .target()
                .unwrap_or_else(|e| panic!("{} builds: {e}", entry.operation_id));
                match classify(&target) {
                    RouteMatch::Read { operation_id } => {
                        assert_eq!(operation_id, entry.operation_id, "{target}")
                    }
                    other => panic!("{target}: {other:?}"),
                }
                checked += 1;
            }
        }
    }
    assert_eq!(checked, 9 * 4 * 3);
}

#[test]
fn every_template_filled_with_one_value_classifies_as_its_entry() {
    let mut checked = 0;
    for entry in all_operations() {
        let target = format!(
            "/api/v1{}",
            entry
                .path_template
                .split('/')
                .map(|s| if is_placeholder(s) { "v" } else { s })
                .collect::<Vec<_>>()
                .join("/")
        );
        match (entry.kind, classify(&target)) {
            (RouteKind::Read, RouteMatch::Read { operation_id }) => {
                assert_eq!(operation_id, entry.operation_id, "{target}")
            }
            (RouteKind::Stream, RouteMatch::Stream) => {}
            (kind, other) => panic!("{target} ({kind:?}): {other:?}"),
        }
        checked += 1;
    }
    assert_eq!(checked, 10);
}

#[tokio::test(flavor = "current_thread")]
async fn the_stream_target_the_client_sends_classifies_as_the_stream() {
    let fake = raw_fake(vec![Step::Write(http_stream_head(SSE)), Step::Stall]).await;
    let client = ContractClient::new(fake.endpoint, &test_timings());
    let scopes = [
        StreamScope::All,
        StreamScope::Mission {
            mission_id: MISSION_ID.to_owned(),
            cursor: None,
        },
        StreamScope::Mission {
            mission_id: "a b/é".to_owned(),
            cursor: Some("c;1/..".to_owned()),
        },
    ];
    let count = scopes.len();
    for scope in scopes {
        let stream = within("open_stream", client.open_stream(scope)).await;
        assert!(stream.is_ok(), "the stream opens: {:?}", stream.err());
    }
    let targets: Vec<String> = fake.requests().into_iter().map(|r| r.target).collect();
    assert_eq!(targets.len(), count, "{targets:?}");
    for target in &targets {
        assert_eq!(classify(target), RouteMatch::Stream, "{target}");
    }
    assert_no_panics();
}

/// The Edge Cases shapes of spec.md, each with its listed result.
fn edge_cases() -> Vec<(&'static str, RouteMatch)> {
    let no = RouteMatch::NoMatch;
    vec![
        // Plain routes and the stream.
        ("/api/v1/project", read("getProject")),
        ("/api/v1/missions", read("listMissions")),
        ("/api/v1/missions/M1", read("getMission")),
        ("/api/v1/missions/project", read("getMission")),
        (
            "/api/v1/missions/M1/work-packages/WP01/detail",
            read("getWorkPackageDetail"),
        ),
        ("/api/v1/events", RouteMatch::Stream),
        ("/api/v1/events?missionId=M1", RouteMatch::Stream),
        // Trailing slash, repeated slashes, an empty placeholder.
        ("/api/v1/project/", no),
        ("/api/v1/events/", no),
        ("/api/v1//project", no),
        ("/api/v1/missions//artifacts", no),
        ("//api/v1/project", no),
        // An extra or a missing segment, an unknown route.
        ("/api/v1/project/x", no),
        ("/api/v1/missions/M1/work-packages", no),
        ("/api/v1/nope", no),
        // No prefix, the bare prefix, a prefix in another case or glued to the path.
        ("/project", no),
        ("/api/v1", no),
        ("/api/v1/", no),
        ("/api/v1?x=1", no),
        ("/API/V1/project", no),
        ("/api/v1project", no),
        ("/api/v2/project", no),
        ("", no),
        // A query string, also an empty one.
        ("/api/v1/project?x=1", read("getProject")),
        ("/api/v1/project?", read("getProject")),
        ("/api/v1/missions/M1?", read("getMission")),
        // A percent-encoded character in a placeholder value matches undecoded.
        ("/api/v1/missions/a%20b", read("getMission")),
        ("/api/v1/missions/a%41b", read("getMission")),
        // In the path: a literal semicolon, an encoded slash, backslash or semicolon in any case.
        ("/api/v1/project;x", no),
        ("/api/v1/missions/a;b", no),
        ("/api/v1/missions/a%2Fb", no),
        ("/api/v1/missions/a%2fb", no),
        ("/api/v1/missions/a%5Cb", no),
        ("/api/v1/missions/a%5cb", no),
        ("/api/v1/missions/a%3Bb", no),
        ("/api/v1/missions/a%3bb", no),
        ("/api/v1/missions%2FM1", no),
        // `.` and `..` segments, also spelled with `%2e`.
        ("/api/v1/missions/.", no),
        ("/api/v1/missions/..", no),
        ("/api/v1/missions/%2e", no),
        ("/api/v1/missions/%2E", no),
        ("/api/v1/missions/%2e%2e", no),
        ("/api/v1/missions/.%2E", no),
        ("/api/v1/./project", no),
        ("/api/v1/../project", no),
        ("/api/v1/missions/M1/%2e%2e/artifacts", no),
        // A literal segment spelled with percent-encoding or in another case.
        ("/api/v1/pr%6Fject", no),
        ("/api/v1/pr%6fject", no),
        ("/api/v1/Project", no),
        ("/api/v1/PROJECT", no),
        // Anywhere in the target: `#`, a literal backslash, a non-ASCII byte.
        ("/api/v1/project#x", no),
        ("/api/v1/project?x=#", no),
        ("/api/v1/project?x=\\", no),
        ("/api/v1/missions/a\\b", no),
        ("/api/v1/project?x=é", no),
        ("/api/v1/missions/é", no),
        ("/api/v1/events?missionId=é", no),
        // The path-only characters in the query string do not change the result.
        ("/api/v1/project?x=;", read("getProject")),
        ("/api/v1/project?x=%2F", read("getProject")),
        ("/api/v1/project?x=%2f", read("getProject")),
        ("/api/v1/project?x=%5C", read("getProject")),
        ("/api/v1/project?x=%3B", read("getProject")),
        ("/api/v1/project?x=%3b", read("getProject")),
        ("/api/v1/project?x=.", read("getProject")),
        ("/api/v1/project?x=..&y=%2e%2e", read("getProject")),
        ("/api/v1/project?path=a//b/../c", read("getProject")),
        ("/api/v1/project?/..", read("getProject")),
        ("/api/v1/events?x=;%2F..", RouteMatch::Stream),
        // The `http::Uri` branch (SPEC-3-01): safe by `is_safe_target`, refused by the `Uri` parse.
        ("/api/v1/project?x=a b", no),
        ("/api/v1/missions/a b", no),
        ("/api/v1/project?x=\"", no),
        // ... and one the `Uri` parse accepts.
        ("/api/v1/project?x={", read("getProject")),
    ]
}

#[test]
fn every_edge_case_shape_has_its_listed_result() {
    let cases = edge_cases();
    let mut checked = 0;
    for (target, expected) in &cases {
        assert_eq!(classify(target), *expected, "{target:?}");
        checked += 1;
    }
    assert_eq!(checked, cases.len());
    assert!(checked >= 70, "{checked}");
}

#[tokio::test(flavor = "current_thread")]
async fn a_target_the_uri_parse_refuses_is_no_match_and_forward_refuses_it() {
    let refused = [
        "/api/v1/project?x=a b",
        "/api/v1/missions/a b",
        "/api/v1/project?x=\"",
    ];
    for target in refused {
        assert_eq!(classify(target), RouteMatch::NoMatch, "{target:?}");
        assert_eq!(
            forward(target).await,
            Err(TransportFailure::InvalidParameter(
                "path_and_query".to_owned()
            )),
            "{target:?}"
        );
    }
    // The `Uri` parse accepts `{`: the project read, and `forward` gets as far as connecting.
    let accepted = "/api/v1/project?x={";
    assert_eq!(classify(accepted), read("getProject"));
    assert_eq!(
        forward(accepted).await,
        Err(TransportFailure::ConnectRefused)
    );
    assert_no_panics();
}

#[tokio::test(flavor = "current_thread")]
async fn every_target_that_classifies_as_an_operation_is_accepted_by_the_pass_through() {
    let mut matched = 0;
    for (target, expected) in edge_cases() {
        let got = classify(target);
        assert_eq!(got, expected, "{target:?}");
        if got == RouteMatch::NoMatch {
            continue;
        }
        // Accepted: `forward` connects (and finds nothing listening) instead of refusing the target.
        assert_eq!(
            forward(target).await,
            Err(TransportFailure::ConnectRefused),
            "{target:?}"
        );
        matched += 1;
    }
    assert_eq!(matched, 24);
    assert_no_panics();
}
