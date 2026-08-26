"use client";

import { trpc } from "@/trpc/client";
import { Button, Input, Card, Checkbox } from "@heroui/react";

export default function Home() {
  const { data: health, isLoading } = trpc.health.useQuery();
  const { data: greeting } = trpc.greet.useQuery({ name: "CarePin User" });

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8 bg-slate-50">
      <Card className="max-w-md w-full shadow-lg border-none bg-white p-2">
        <Card.Header className="flex flex-col gap-1 items-center justify-center pb-0 pt-6 px-6">
          <div className="w-14 h-14 rounded-full bg-teal-100 text-teal-600 flex items-center justify-center font-black text-2xl mb-2">
            CP
          </div>
          <Card.Title className="text-2xl font-bold text-slate-800">CarePin Coordinator</Card.Title>
          <Card.Description className="text-sm text-slate-500">Sign in to manage your visits</Card.Description>
        </Card.Header>

        <Card.Content className="px-6 py-6 flex flex-col gap-4">
          <Input 
            required 
            name="email"
            type="email" 
            placeholder="Enter your email"
            aria-label="Email"
          />
          <Input 
            required 
            name="password"
            type="password" 
            placeholder="Enter your password"
            aria-label="Password"
          />
          <div className="flex py-2 px-1 justify-between items-center">
            <Checkbox className="text-sm text-slate-600">
              Remember me
            </Checkbox>
            <a href="#" className="text-sm text-blue-600 hover:underline">
              Forgot password?
            </a>
          </div>
        </Card.Content>
        
        <Card.Footer className="flex flex-col gap-4 pt-0 px-6 pb-6">
          <Button variant="primary" size="lg" fullWidth>
            Sign in
          </Button>
          
          <hr className="w-full border-slate-200" />
          
          <div className="bg-slate-50 w-full p-4 rounded-xl text-left border border-slate-100 space-y-2 mt-2">
            <div className="flex justify-between items-center text-sm">
              <span className="text-slate-500">tRPC Status:</span>
              <span className="font-semibold text-teal-600">
                {isLoading ? "Checking..." : health?.status?.toUpperCase()}
              </span>
            </div>
            {greeting && (
              <div className="pt-2 border-t border-slate-200 text-xs text-slate-600">
                {greeting.greeting}
              </div>
            )}
          </div>
        </Card.Footer>
      </Card>
    </main>
  );
}
