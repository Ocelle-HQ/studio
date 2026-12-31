//! FR-011 (Studio #31, User Story 5 scenario 5): `ServiceEndpoint::loopback` refuses port 0, on which nothing can
//! listen, and accepts every other port as before.

use studio_core::endpoint::{EndpointError, ServiceEndpoint};

#[test]
fn loopback_refuses_port_zero_and_accepts_one_to_65535() {
    assert_eq!(
        ServiceEndpoint::loopback(0).err(),
        Some(EndpointError::ZeroPort)
    );

    // The bounds of the accepted range, with what an accepted endpoint holds.
    for port in [1, 65535] {
        let endpoint = ServiceEndpoint::loopback(port)
            .unwrap_or_else(|e| panic!("port {port} is accepted, got {e:?}"));
        assert_eq!(endpoint.port(), port);
        assert_eq!(endpoint.generation(), 0, "loopback keeps generation 0");
        assert_eq!(endpoint.host_header(), format!("127.0.0.1:{port}"));
    }
}
