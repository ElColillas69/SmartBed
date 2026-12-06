import time

import spidev


class LDR:
    def __init__(self, channel=1):
        self.channel = channel
        self.spi = spidev.SpiDev()
        self.spi.open(0, 0)              # same MCP3008 as the FSR402
        self.spi.max_speed_hz = 1000000
        self.spi.mode = 0

    def read_raw(self):
        result = self.spi.xfer2([1, (8 + self.channel) << 4, 0])
        return ((result[1] & 3) << 8) | result[2]

    def close(self):
        self.spi.close()


if __name__ == "__main__":
    sensor = LDR()
    print("Reading the LDR on MCP3008 channel 1.")
    print("Cover it with your hand, then shine your phone torch on it. CTRL+C to stop.\n")
    try:
        while True:
            print(f"Light: {sensor.read_raw()}/1023")
            time.sleep(0.5)
    except KeyboardInterrupt:
        print("\nTest stopped.")
    finally:
        sensor.close()
