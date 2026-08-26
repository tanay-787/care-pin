import { createTRPCReact } from "@trpc/react-query";
import type { AppRouter } from "@carepin/api";

export const trpc = createTRPCReact<AppRouter>();
