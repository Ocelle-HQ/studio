//! FR-004 (Studio #31, User Story 4): a change stream reports the endpoint and the service generation it was opened
//! against, live or ended at once, so a host can compare it with `CoreStatus::generation` after a restart.
#![cfg(unix)]

mod common;

use std::sync::Arc;

use common::*;
use studio_core::client::ContractClient;
use studio_core::endpoint::ServiceEndpoint;
use studio_core::sse::{ChangeStream, StreamEvent, StreamScope, UnavailableReason};
use studio_core::Core;

async fn open(client: &ContractClient) -> ChangeStream {
    match within("open_stream", client.open_stream(StreamScope::All)).await {
        Ok(stream) => stream,
        Err(refusal) => panic!("open_stream refused: {refusal:?}"),
    }
}

async fn open_through(core: &Core) -> ChangeStream {
    match within("open_stream", core.open_stream(StreamScope::All)).await {
        Ok(stream) => stream,
        Err(refusal) => panic!("open_stream refused: {refusal:?}"),
    }
}

/// The stream's only item is a terminal "refused" or "unavailable", and then it is over.
async fn assert_only_terminal(stream: &mut ChangeStream) {
    match within("next", stream.next()).await {
        Some(StreamEvent::Refused { .. } | StreamEvent::Unavailable { .. }) => {}
        other => panic!("expected a terminal item, got {other:?}"),
    }
    assert_eq!(within("next", stream.next()).await, None);
}

#[tokio::test]
async fn a_live_stream_reports_the_endpoint_and_generation_it_was_opened_against() {
    let running = stub(StubSpec::default()).await;
    let mut stream = open(&ContractClient::new(running.endpoint, &test_timings())).await;
    assert_eq!(stream.endpoint(), running.endpoint);
    assert_eq!(stream.generation(), running.endpoint.generation());
    assert_eq!(
        stream.generation(),
        0,
        "a loopback endpoint is generation 0"
    );
    // It is live: its first item is a change, and it still reports the same afterwards.
    match within("next", stream.next()).await {
        Some(StreamEvent::Change(_)) => {}
        other => panic!("expected a change, got {other:?}"),
    }
    assert_eq!(stream.endpoint(), running.endpoint);
    assert_eq!(stream.generation(), 0);
    assert_no_panics();
}

#[tokio::test]
async fn a_stream_that_never_connected_reports_the_endpoint_it_was_opened_against() {
    let probe = std::net::TcpListener::bind("127.0.0.1:0").expect("binds");
    let port = probe.local_addr().expect("address").port();
    drop(probe);
    let endpoint = ServiceEndpoint::loopback(port).expect("a non-zero port");
    let mut stream = open(&ContractClient::new(endpoint, &test_timings())).await;
    assert_eq!(stream.endpoint(), endpoint);
    assert_eq!(stream.generation(), 0);
    match within("next", stream.next()).await {
        Some(StreamEvent::Unavailable {
            reason: UnavailableReason::ConnectRefused,
            ..
        }) => {}
        other => panic!("expected a refused connection, got {other:?}"),
    }
    assert_eq!(within("next", stream.next()).await, None);
    // Ended, it still reports what it was opened against.
    assert_eq!(stream.endpoint(), endpoint);
    assert_eq!(stream.generation(), 0);
    assert_no_panics();
}

#[tokio::test(flavor = "multi_thread", worker_threads = 2)]
async fn after_a_restart_an_old_stream_is_of_an_older_generation_and_a_new_one_matches() {
    let rig = CoreRig::new(&["ready"], None);
    let (core, subscription) =
        Core::start(rig.config(Arc::new(FixedDiscovery(fake_service())))).expect("starts");
    let mut watcher = Watcher::new(subscription);
    within("ready", watcher.wait_for_nth("ready", "Ready", 1)).await;
    let first = core.ready_endpoint().expect("ready");
    assert_eq!(first.generation(), 1);

    // Generation N: the fake service has no stream route, so the stream ends at once with its only item.
    let mut old = open_through(&core).await;
    assert_eq!(old.endpoint(), first);
    assert_eq!(old.generation(), 1);
    assert_eq!(old.generation(), core.status().generation);
    assert_only_terminal(&mut old).await;
    assert_eq!(old.endpoint(), first, "an ended stream keeps its endpoint");
    assert_eq!(old.generation(), 1);

    // The service restarts as generation N+1.
    rig.crash_now();
    within("restarted", watcher.wait_for_nth("ready", "Ready", 2)).await;
    let second = core.ready_endpoint().expect("ready again");
    assert_eq!(core.status().generation, 2);
    assert_eq!(second.generation(), 2);
    assert_ne!(old.generation(), core.status().generation);
    assert_eq!(old.endpoint(), first);

    // A stream opened after the restart matches the core's generation and endpoint.
    let mut new = open_through(&core).await;
    assert_eq!(new.generation(), core.status().generation);
    assert_eq!(new.endpoint(), second);
    assert_only_terminal(&mut new).await;
    assert_eq!(new.generation(), 2);

    within("stop", core.stop()).await.expect("stop succeeds");
    assert_no_panics();
}
