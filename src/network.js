
const os = require("os");

function getNetworkInfo() {
  const interfaces = os.networkInterfaces();

  const network = {
    hotspot: null,
    wifi: null,
    other: []
  };

  for (const [interfaceName, addresses] of Object.entries(interfaces)) {
    for (const info of addresses || []) {
      if (
        info.family !== "IPv4" ||
        info.internal ||
        info.address.startsWith("169.254.")
      ) {
        continue;
      }

      const entry = {
        interface: interfaceName,
        ip: info.address,
        url: `http://${info.address}:3000`
      };

      // Android hotspot interface on your tablet
      if (interfaceName === "ap0") {
        network.hotspot = entry;
      }

      // Android Wi-Fi interface on your tablet
      else if (interfaceName === "wlan0") {
        network.wifi = entry;
      }

      else {
        network.other.push(entry);
      }
    }
  }

  return network;
}

module.exports = { getNetworkInfo };

