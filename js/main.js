export function parseRoute(hash) {
  const parts = (hash || "").replace(/^#\/?/, "").split("/").filter(Boolean);
  if (parts.length === 0) return { page: "home" };
  if (parts[0] === "topic" && parts[1]) return { page: "topic", topicId: parts[1] };
  if (parts[0] === "learn" && parts[1] && parts[2]) {
    return { page: "learn", topicId: parts[1], activityId: parts[2] };
  }
  if (parts[0] === "grown-ups") return { page: "dashboard" };
  return { page: "home" };
}
