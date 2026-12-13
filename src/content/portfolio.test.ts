import { describe, expect, it } from "vitest";

import { filterProjectsByCategory, groupProjectsByCategory, selectedProjects } from "./portfolio";

describe("filterProjectsByCategory", () => {
  it("shows all ten works in descending creation order by default", () => {
    const slugs = [
      "gh-sync-issues",
      "vercel-container-rust-backend-server",
      "utakata-my-gas-ts",
      "entities-models",
      "zenn-book-studio",
      "my-money-check-app",
      "gh-pj-synker",
      "utakata-ui",
      "utakata-cc-mod",
      "gearmesh",
    ];
    expect(filterProjectsByCategory().map((project) => project.slug)).toEqual(slugs);
    expect(filterProjectsByCategory("all").map((project) => project.slug)).toEqual(slugs);
  });

  it.each([
    ["app", ["vercel-container-rust-backend-server", "zenn-book-studio", "my-money-check-app"]],
    ["library", ["entities-models", "utakata-ui"]],
    ["tool", ["gh-sync-issues", "utakata-my-gas-ts", "gh-pj-synker", "utakata-cc-mod", "gearmesh"]],
  ])("returns only %s works in descending creation order", (category, slugs) => {
    expect(filterProjectsByCategory(category).map((project) => project.slug)).toEqual(slugs);
  });
});

it("keeps the Home selections in their editorial order", () => {
  expect(selectedProjects.map((project) => project.slug)).toEqual([
    "zenn-book-studio",
    "utakata-ui",
    "gearmesh",
  ]);
});

describe("groupProjectsByCategory", () => {
  it("groups works by category in a fixed order and keeps the newest first inside each group", () => {
    expect(
      groupProjectsByCategory(filterProjectsByCategory()).map((group) => [
        group.key,
        group.projects.map((project) => project.slug),
      ]),
    ).toEqual([
      ["app", ["vercel-container-rust-backend-server", "zenn-book-studio", "my-money-check-app"]],
      ["library", ["entities-models", "utakata-ui"]],
      [
        "tool",
        ["gh-sync-issues", "utakata-my-gas-ts", "gh-pj-synker", "utakata-cc-mod", "gearmesh"],
      ],
    ]);
  });

  it("omits categories that have no works", () => {
    expect(
      groupProjectsByCategory(filterProjectsByCategory("library")).map((group) => group.key),
    ).toEqual(["library"]);
  });
});
