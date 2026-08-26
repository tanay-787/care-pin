import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter, createTRPCContext } from "@carepin/api";
import { auth } from "@/lib/auth/server";

const handler = async (req: Request) => {
  const { data: session } = await auth.getSession();
  
  return fetchRequestHandler({
    endpoint: "/api/trpc",
    req,
    router: appRouter,
    createContext: () => createTRPCContext({ req, userId: session?.user?.id }),
  });
};

export { handler as GET, handler as POST };
