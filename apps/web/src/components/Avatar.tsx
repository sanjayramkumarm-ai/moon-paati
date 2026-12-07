import { findAvatar } from "../lib/avatars";

export default function Avatar({ id, size = 64 }: { id: string; size?: number }) {
  const avatar = findAvatar(id);

  return (
    <div
      role="img"
      aria-label={avatar.label + " avatar"}
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: avatar.color,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: Math.round(size * 0.55),
        flexShrink: 0,
      }}
    >
      {avatar.emoji}
    </div>
  );
}
