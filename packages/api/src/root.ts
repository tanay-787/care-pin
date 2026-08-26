import { z } from "zod";
import { router, publicProcedure } from "./trpc";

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
});

export type AppRouter = typeof appRouter;
