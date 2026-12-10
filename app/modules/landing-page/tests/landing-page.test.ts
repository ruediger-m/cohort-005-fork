import { describe, it, expect, beforeEach } from "vitest";
import { createTestDb, seedBaseData, type TestDb } from "~/test/setup";
import * as schema from "~/db/schema";
import { CourseStatus } from "~/db/schema";
import { markdown } from "~/lib/text";
import { createLandingPage } from "../index.server";

let db: TestDb;
let instructorId: number;
let programmingId: number;
let baseCourseId: number;

beforeEach(() => {
  db = createTestDb();
  const base = seedBaseData(db);
  instructorId = base.instructor.id;
  programmingId = base.category.id;
  baseCourseId = base.course.id;
});

function landing() {
  return createLandingPage(db).get();
}

// ─── Fixtures ───
// The landing page only reads. Nothing in this module writes courses,
// modules or lessons, so rows go in directly, in this one block.

let slugCounter = 0;

function addCategory(name: string) {
  return db
    .insert(schema.categories)
    .values({ name, slug: name.toLowerCase() })
    .returning()
    .get().id;
}

function addCourse(
  title: string,
  options: {
    status?: CourseStatus;
    categoryId?: number;
    createdAt?: string;
  } = {}
) {
  slugCounter += 1;
  return db
    .insert(schema.courses)
    .values({
      title,
      slug: `course-${slugCounter}`,
      description: `About ${title}`,
      salesCopy: markdown(title),
      instructorId,
      categoryId: options.categoryId ?? programmingId,
      status: options.status ?? CourseStatus.Published,
      createdAt: options.createdAt,
    })
    .returning()
    .get().id;
}

function addLessons(courseId: number, perModule: number[]) {
  perModule.forEach((lessonCount, position) => {
    const moduleId = db
      .insert(schema.modules)
      .values({ courseId, title: `Module ${position}`, position })
      .returning()
      .get().id;
    for (let i = 0; i < lessonCount; i++) {
      db.insert(schema.lessons)
        .values({ moduleId, title: `Lesson ${i}`, position: i })
        .run();
    }
  });
}

function setEveryCourseStatus(status: CourseStatus) {
  db.update(schema.courses).set({ status }).run();
}

// ─── Tests ───

describe("featured courses", () => {
  it("lists the three newest published courses, newest first", () => {
    addCourse("Oldest", { createdAt: "2098-01-01T00:00:00.000Z" });
    addCourse("Newest", { createdAt: "2098-04-01T00:00:00.000Z" });
    addCourse("Middle", { createdAt: "2098-03-01T00:00:00.000Z" });
    addCourse("Second", { createdAt: "2098-03-15T00:00:00.000Z" });

    const titles = landing().featuredCourses.map((course) => course.title);

    expect(titles).toEqual(["Newest", "Second", "Middle"]);
  });

  it("leaves out drafts and archived courses", () => {
    addCourse("Draft", {
      status: CourseStatus.Draft,
      createdAt: "2099-01-01T00:00:00.000Z",
    });
    addCourse("Archived", {
      status: CourseStatus.Archived,
      createdAt: "2099-01-01T00:00:00.000Z",
    });

    const titles = landing().featuredCourses.map((course) => course.title);

    expect(titles).toEqual(["Test Course"]);
  });

  it("counts each course's lessons across all its modules", () => {
    const course = addCourse("Big", {
      createdAt: "2099-01-01T00:00:00.000Z",
    });
    addLessons(course, [2, 3]);

    const [big, base] = landing().featuredCourses;

    expect(big).toMatchObject({
      title: "Big",
      lessonCount: 5,
      instructorName: "Test Instructor",
      description: "About Big",
    });
    expect(base).toMatchObject({ title: "Test Course", lessonCount: 0 });
  });

  it("is empty when nothing is published", () => {
    setEveryCourseStatus(CourseStatus.Draft);

    expect(landing().featuredCourses).toEqual([]);
  });
});

describe("topics", () => {
  it("lists only categories with a published course, busiest first", () => {
    const design = addCategory("Design");
    const data = addCategory("Data");
    addCategory("Empty");
    const ops = addCategory("Ops");
    addCourse("Figma", { categoryId: design });
    addCourse("Tokens", { categoryId: design });
    addCourse("Charts", { categoryId: data });
    addCourse("Draft ops", { categoryId: ops, status: CourseStatus.Draft });

    expect(landing().topics).toEqual([
      { name: "Design", slug: "design", courseCount: 2 },
      { name: "Data", slug: "data", courseCount: 1 },
      { name: "Programming", slug: "programming", courseCount: 1 },
    ]);
  });

  it("lists at most six topics, but counts them all in the stats", () => {
    for (const name of ["A", "B", "C", "D", "E", "F", "G"]) {
      addCourse(`${name} course`, { categoryId: addCategory(name) });
    }

    const { topics, stats } = landing();

    expect(topics).toHaveLength(6);
    expect(topics.map((topic) => topic.name)).not.toContain("Programming");
    expect(stats).toMatchObject({ courseCount: 8, topicCount: 8 });
  });
});

describe("stats", () => {
  it("counts published courses, their topics and their lessons", () => {
    const design = addCategory("Design");
    addCategory("Empty");
    addLessons(baseCourseId, [4]);
    addLessons(addCourse("Figma", { categoryId: design }), [1, 2]);
    addLessons(addCourse("Draft", { status: CourseStatus.Draft }), [10]);

    expect(landing().stats).toEqual({
      courseCount: 2,
      topicCount: 2,
      lessonCount: 7,
    });
  });

  it("counts every published course, not only the featured ones", () => {
    for (let i = 0; i < 5; i++) addCourse(`Course ${i}`);

    expect(landing().stats.courseCount).toBe(6);
    expect(landing().featuredCourses).toHaveLength(3);
  });

  it("is all zeros for an empty catalogue", () => {
    setEveryCourseStatus(CourseStatus.Archived);

    expect(landing().stats).toEqual({
      courseCount: 0,
      topicCount: 0,
      lessonCount: 0,
    });
  });
});
