import { View, ActivityIndicator } from "react-native";
import { Text, Card, Button } from "heroui-native";
import { authClient } from "@/utils/auth";
import { trpc } from "@/utils/trpc";
import { useState } from "react";

export default function Dashboard() {
  const { data: session } = authClient.useSession();
  const { data: trpcMe, isLoading: isTrpcLoading, error: trpcError } = trpc.me.useQuery();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleSignOut = async () => {
    setIsLoggingOut(true);
    await authClient.signOut();
    // No need to manually navigate or set isLoggingOut(false) here,
    // because AuthGuard in _layout.tsx will reactively unmount this screen
    // and redirect the user back to the sign-in page!
  };

  return (
    <View className="flex-1 items-center justify-center bg-slate-50 p-6">
      <Card className="w-full max-w-sm bg-white shadow-md border-none px-6 py-8 flex-col items-center gap-4">
        <View className="w-16 h-16 rounded-full bg-teal-100 items-center justify-center mb-2">
          <Text className="text-teal-600 font-black text-3xl">CP</Text>
        </View>
        <Text className="text-2xl font-bold text-slate-800 text-center">
          Welcome, {session?.user?.name || "Nurse"}!
        </Text>
        
        <View className="bg-slate-100 w-full p-3 rounded-lg border border-slate-200 mt-2">
          <Text className="text-sm font-semibold text-slate-700 mb-1">tRPC Auth Status:</Text>
          {isTrpcLoading ? (
             <ActivityIndicator size="small" color="#0f766e" />
          ) : trpcError ? (
             <Text className="text-xs text-red-500">Not authenticated on API ({trpcError.message})</Text>
          ) : (
             <Text className="text-xs text-teal-600 font-medium">✅ {trpcMe?.message}</Text>
          )}
        </View>

        <Text className="text-slate-500 text-center mt-2">
          Your dashboard is ready. We will add shift management here soon.
        </Text>
        <Button variant="danger" onPress={handleSignOut} isDisabled={isLoggingOut} className="mt-4 w-full">
          {isLoggingOut ? (
            <ActivityIndicator color="white" />
          ) : (
            <Button.Label>Sign out</Button.Label>
          )}
        </Button>
      </Card>
    </View>
  );
}
