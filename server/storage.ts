import { 
  users, profiles, universities, shortlists, lockedUniversities, tasks,
  type User, type InsertUser, type Profile, type InsertProfile, type University, 
  type Shortlist, type LockedUniversity, type Task, type InsertTask
} from "@shared/schema";
import { db } from "./db";
import { eq, and } from "drizzle-orm";

export interface IStorage {
  // User
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Profile
  getProfile(userId: number): Promise<Profile | undefined>;
  createProfile(userId: number, profile: InsertProfile): Promise<Profile>;
  updateProfile(userId: number, profile: Partial<InsertProfile>): Promise<Profile>;

  // Universities
  getUniversities(): Promise<University[]>;
  getUniversity(id: number): Promise<University | undefined>;
  createUniversity(uni: Omit<University, "id">): Promise<University>; // For seeding

  // Shortlist
  getShortlist(userId: number): Promise<University[]>;
  addToShortlist(userId: number, universityId: number): Promise<Shortlist>;
  removeFromShortlist(userId: number, universityId: number): Promise<void>;

  // Locked
  getLockedUniversities(userId: number): Promise<University[]>;
  addLockedUniversity(userId: number, universityId: number): Promise<LockedUniversity>;
  removeLockedUniversity(userId: number, universityId: number): Promise<void>;

  // Tasks
  getTasks(userId: number): Promise<Task[]>;
  createTask(userId: number, task: InsertTask): Promise<Task>;
  updateTask(id: number, updates: Partial<Task>): Promise<Task>;
}

export class DatabaseStorage implements IStorage {
  // User
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  // Profile
  async getProfile(userId: number): Promise<Profile | undefined> {
    const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId));
    return profile;
  }

  async createProfile(userId: number, insertProfile: InsertProfile): Promise<Profile> {
    const [profile] = await db.insert(profiles).values({ ...insertProfile, userId }).returning();
    return profile;
  }

  async updateProfile(userId: number, updates: Partial<InsertProfile>): Promise<Profile> {
    const [updated] = await db.update(profiles)
      .set(updates)
      .where(eq(profiles.userId, userId))
      .returning();
    return updated;
  }

  // Universities
  async getUniversities(): Promise<University[]> {
    return await db.select().from(universities);
  }

  async getUniversity(id: number): Promise<University | undefined> {
    const [uni] = await db.select().from(universities).where(eq(universities.id, id));
    return uni;
  }

  async createUniversity(uni: Omit<University, "id">): Promise<University> {
    const [newUni] = await db.insert(universities).values(uni).returning();
    return newUni;
  }

  // Shortlist
  async getShortlist(userId: number): Promise<University[]> {
    const result = await db.select({
      university: universities
    })
    .from(shortlists)
    .innerJoin(universities, eq(shortlists.universityId, universities.id))
    .where(eq(shortlists.userId, userId));
    
    return result.map(r => r.university);
  }

  async addToShortlist(userId: number, universityId: number): Promise<Shortlist> {
    const [item] = await db.insert(shortlists).values({ userId, universityId }).returning();
    return item;
  }

  async removeFromShortlist(userId: number, universityId: number): Promise<void> {
    await db.delete(shortlists).where(
      and(eq(shortlists.userId, userId), eq(shortlists.universityId, universityId))
    );
  }

  // Locked
  async getLockedUniversities(userId: number): Promise<University[]> {
    const result = await db.select({
      university: universities
    })
    .from(lockedUniversities)
    .innerJoin(universities, eq(lockedUniversities.universityId, universities.id))
    .where(eq(lockedUniversities.userId, userId));
    
    return result.map(r => r.university);
  }

  async addLockedUniversity(userId: number, universityId: number): Promise<LockedUniversity> {
    const [item] = await db.insert(lockedUniversities).values({ userId, universityId }).returning();
    return item;
  }

  async removeLockedUniversity(userId: number, universityId: number): Promise<void> {
    await db.delete(lockedUniversities).where(
      and(eq(lockedUniversities.userId, userId), eq(lockedUniversities.universityId, universityId))
    );
  }

  // Tasks
  async getTasks(userId: number): Promise<Task[]> {
    return await db.select().from(tasks).where(eq(tasks.userId, userId));
  }

  async createTask(userId: number, task: InsertTask): Promise<Task> {
    const [newTask] = await db.insert(tasks).values({ ...task, userId }).returning();
    return newTask;
  }

  async updateTask(id: number, updates: Partial<Task>): Promise<Task> {
    const [updated] = await db.update(tasks).set(updates).where(eq(tasks.id, id)).returning();
    return updated;
  }
}

export const storage = new DatabaseStorage();
