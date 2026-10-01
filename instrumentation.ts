// Berjalan sekali saat server Next boot (perlu experimental.instrumentationHook)
// Paksa DNS IPv4-first: container/VPN sering memberi IPv6 NAT64 yang unreachable
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const dns = await import("dns");
    dns.setDefaultResultOrder("ipv4first");
  }
}
