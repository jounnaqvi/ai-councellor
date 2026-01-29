import { z } from 'zod';
import { insertUserSchema, insertProfileSchema, insertTaskSchema, insertShortlistSchema, insertLockedUniversitySchema, users, profiles, universities, tasks, shortlists, lockedUniversities } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
  unauthorized: z.object({
    message: z.string(),
  }),
};

export const api = {
  auth: {
    register: {
      method: 'POST' as const,
      path: '/api/register',
      input: insertUserSchema.extend({ fullName: z.string() }),
      responses: {
        201: z.custom<typeof users.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    login: {
      method: 'POST' as const,
      path: '/api/login',
      input: insertUserSchema,
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    },
    logout: {
      method: 'POST' as const,
      path: '/api/logout',
      responses: {
        200: z.void(),
      },
    },
    me: {
      method: 'GET' as const,
      path: '/api/user',
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    },
  },
  profile: {
    get: {
      method: 'GET' as const,
      path: '/api/profile',
      responses: {
        200: z.custom<typeof profiles.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    update: {
      method: 'POST' as const,
      path: '/api/profile',
      input: insertProfileSchema.partial(),
      responses: {
        200: z.custom<typeof profiles.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },
  universities: {
    list: {
      method: 'GET' as const,
      path: '/api/universities',
      input: z.object({
        country: z.string().optional(),
        difficulty: z.string().optional(),
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof universities.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/universities/:id',
      responses: {
        200: z.custom<typeof universities.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
  },
  shortlist: {
    list: {
      method: 'GET' as const,
      path: '/api/shortlist',
      responses: {
        200: z.array(z.custom<typeof universities.$inferSelect>()),
      },
    },
    add: {
      method: 'POST' as const,
      path: '/api/shortlist',
      input: z.object({ universityId: z.number() }),
      responses: {
        201: z.custom<typeof shortlists.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    remove: {
      method: 'DELETE' as const,
      path: '/api/shortlist/:id',
      responses: {
        200: z.void(),
      },
    },
  },
  locked: {
    get: {
      method: 'GET' as const,
      path: '/api/locked',
      responses: {
        200: z.array(z.custom<typeof universities.$inferSelect>()),
      },
    },
    add: {
      method: 'POST' as const,
      path: '/api/locked',
      input: z.object({ universityId: z.number() }),
      responses: {
        201: z.custom<typeof lockedUniversities.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    remove: {
      method: 'DELETE' as const,
      path: '/api/locked/:id',
      responses: {
        200: z.void(),
      },
    },
  },
  tasks: {
    list: {
      method: 'GET' as const,
      path: '/api/tasks',
      responses: {
        200: z.array(z.custom<typeof tasks.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/tasks',
      input: insertTaskSchema,
      responses: {
        201: z.custom<typeof tasks.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/tasks/:id',
      input: z.object({ status: z.string(), description: z.string().optional() }).partial(),
      responses: {
        200: z.custom<typeof tasks.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
  },
  chat: {
    send: {
      method: 'POST' as const,
      path: '/api/chat',
      input: z.object({ message: z.string(), context: z.any().optional() }),
      responses: {
        200: z.object({ message: z.string(), actions: z.array(z.any()).optional() }),
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
