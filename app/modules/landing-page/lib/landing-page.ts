import { and, count, countDistinct, desc, eq, inArray } from "drizzle-orm";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import * as schema from "~/db/schema";
import {
  categories,
  courses,
  CourseStatus,
  lessons,
  modules,
  users,
} from "~/db/schema";

export type Db = BetterSQLite3Database<typeof schema>;

const FEATURED_COURSE_LIMIT = 3;
const TOPIC_LIMIT = 6;

export type FeaturedCourse = {
  id: number;
  title: string;
  slug: string;
  description: string;
  coverImageUrl: string | null;
  instructorName: string;
  lessonCount: number;
};

export type Topic = { name: string; slug: string; courseCount: number };

export type LandingStats = {
  courseCount: number;
  topicCount: number;
  lessonCount: number;
};

export type LandingPage = {
  featuredCourses: FeaturedCourse[];
  topics: Topic[];
  stats: LandingStats;
};

const isPublished = eq(courses.status, CourseStatus.Published);

function getNewestPublishedCourses(db: Db) {
  return db
    .select({
      id: courses.id,
      title: courses.title,
      slug: courses.slug,
      description: courses.description,
      coverImageUrl: courses.coverImageUrl,
      instructorName: users.name,
    })
    .from(courses)
    .innerJoin(users, eq(courses.instructorId, users.id))
    .where(isPublished)
    .orderBy(desc(courses.createdAt), desc(courses.id))
    .limit(FEATURED_COURSE_LIMIT)
    .all();
}

function getLessonCounts(db: Db, courseIds: number[]) {
  const rows = db
    .select({ courseId: modules.courseId, lessonCount: count(lessons.id) })
    .from(modules)
    .innerJoin(lessons, eq(lessons.moduleId, modules.id))
    .where(inArray(modules.courseId, courseIds))
    .groupBy(modules.courseId)
    .all();
  return new Map(rows.map((row) => [row.courseId, row.lessonCount]));
}

function getFeaturedCourses(db: Db): FeaturedCourse[] {
  const newest = getNewestPublishedCourses(db);
  const lessonCounts = getLessonCounts(
    db,
    newest.map((course) => course.id)
  );
  return newest.map((course) => ({
    ...course,
    lessonCount: lessonCounts.get(course.id) ?? 0,
  }));
}

function getTopics(db: Db): Topic[] {
  return db
    .select({
      name: categories.name,
      slug: categories.slug,
      courseCount: count(courses.id),
    })
    .from(categories)
    .innerJoin(courses, and(eq(courses.categoryId, categories.id), isPublished))
    .groupBy(categories.id)
    .orderBy(desc(count(courses.id)), categories.name)
    .limit(TOPIC_LIMIT)
    .all();
}

function countPublishedCoursesAndTopics(db: Db) {
  const row = db
    .select({
      courseCount: count(courses.id),
      topicCount: countDistinct(courses.categoryId),
    })
    .from(courses)
    .where(isPublished)
    .get();
  return {
    courseCount: row?.courseCount ?? 0,
    topicCount: row?.topicCount ?? 0,
  };
}

function countPublishedLessons(db: Db) {
  const row = db
    .select({ lessonCount: count(lessons.id) })
    .from(lessons)
    .innerJoin(modules, eq(lessons.moduleId, modules.id))
    .innerJoin(courses, eq(modules.courseId, courses.id))
    .where(isPublished)
    .get();
  return row?.lessonCount ?? 0;
}

export function getLandingPage(db: Db): LandingPage {
  return {
    featuredCourses: getFeaturedCourses(db),
    topics: getTopics(db),
    stats: {
      ...countPublishedCoursesAndTopics(db),
      lessonCount: countPublishedLessons(db),
    },
  };
}
