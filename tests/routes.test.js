import { test, assertEqual } from "./run.js";
import { parseRoute } from "../js/main.js";
import { registry, getTopic, getActivity } from "../js/registry.js";

test("routes: empty and #/ go home", () => {
  assertEqual(parseRoute(""), { page: "home" });
  assertEqual(parseRoute("#/"), { page: "home" });
});
test("routes: topic", () =>
  assertEqual(parseRoute("#/topic/multiplication"), { page: "topic", topicId: "multiplication" }));
test("routes: learn", () =>
  assertEqual(parseRoute("#/learn/multiplication/area-model"), {
    page: "learn", topicId: "multiplication", activityId: "area-model",
  }));
test("routes: grown-ups", () => assertEqual(parseRoute("#/grown-ups"), { page: "dashboard" }));
test("routes: junk goes home", () => assertEqual(parseRoute("#/banana/split"), { page: "home" }));

test("registry: multiplication is ready with 3 loadable activities", () => {
  const t = getTopic("multiplication");
  assertEqual(t.status, "ready");
  assertEqual(t.activities.length, 3);
  assertEqual(t.activities.every((a) => typeof a.load === "function"), true);
});
test("registry: every ready topic's activities are all loadable", () => {
  for (const topic of registry) {
    if (topic.status !== "ready") continue;
    for (const act of topic.activities) {
      assertEqual(typeof act.load, "function", `${topic.id}/${act.id} needs a load function`);
    }
  }
});
test("registry: wave-two topics are coming soon", () => {
  for (const id of ["geometry", "measurement", "data-graphs", "algebra-thinking"]) {
    assertEqual(getTopic(id).status, "soon", id);
  }
});
test("registry: activity lookup", () => {
  assertEqual(getActivity("multiplication", "times-tables").name, "Times tables playground");
  assertEqual(getActivity("multiplication", "nope"), undefined);
});
