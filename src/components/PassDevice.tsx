interface PassDeviceProps {
  playerName: string;
  onReady: () => void;
}

export default function PassDevice({ playerName, onReady }: PassDeviceProps) {
  return (
    <div className="pass-device">
      <h2>Pass the device to</h2>
      <div className="pass-player-name">{playerName}</div>
      <button className="btn btn-primary" onClick={onReady}>
        I'm {playerName} — Show My Cards
      </button>
    </div>
  );
}
