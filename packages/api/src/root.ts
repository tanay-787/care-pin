import { z } from "zod";
import { router, publicProcedure, protectedProcedure } from "./trpc";

export const appRouter = router({
  health: publicProcedure.query(() => {
    return {
      status: "ok",
      message: "CarePin tRPC is live and operational!",
      timestamp: new Date().toISOString(),
    };
  }),

  greet: publicProcedure
    .input(z.object({ name: z.string().default("Care Worker") }))
    .query(({ input }) => {
      return {
        greeting: `Hello, ${input.name}! Welcome to CarePin.`,
      };
    }),

  me: protectedProcedure.query(({ ctx }) => {
    return {
      userId: ctx.userId,
      message: "You are successfully authenticated across the full stack!",
    };
  }),
});

export type AppRouter = typeof appRouter;
