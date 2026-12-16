import assert from "node:assert/strict";
import test from "node:test";

import { TaskDecomposer } from "../src/goal/decomposition/task-decomposer";
import type { GoalTask } from "../src/goal/decomposition/goal-task";

test("TaskDecomposer.decompose returns 6 tasks with order 1 to 6", () => {
  const decomposer = new TaskDecomposer();

  const tasks = decomposer.decompose("goal-1", "summarize the document");

  assert.equal(tasks.length, 6);

  tasks.forEach((task, index) => {
    assert.equal(task.order, index + 1);
  });
});

test("TaskDecomposer gives every task the given goalId", () => {
  const decomposer = new TaskDecomposer();

  const tasks = decomposer.decompose("goal-42", "do something");

  tasks.forEach((task) => {
    assert.equal(task.goalId, "goal-42");
  });
});

test("TaskDecomposer marks every task as not completed", () => {
  const decomposer = new TaskDecomposer();

  const tasks = decomposer.decompose("goal-1", "do something");

  tasks.forEach((task) => {
    assert.equal(task.completed, false);
  });
});

test("TaskDecomposer every description contains the objective text", () => {
  const decomposer = new TaskDecomposer();

  const tasks = decomposer.decompose("goal-1", "analyze the quarterly report");

  tasks.forEach((task) => {
    assert.ok(
      task.description.includes("analyze the quarterly report"),
      `description "${task.description}" does not contain objective`,
    );
  });
});

test("TaskDecomposer task ids are unique", () => {
  const decomposer = new TaskDecomposer();

  const tasks = decomposer.decompose("goal-1", "do something");

  const ids = tasks.map((task) => task.id);
  const uniqueIds = new Set(ids);

  assert.equal(uniqueIds.size, ids.length);
});
