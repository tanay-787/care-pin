import { View, ActivityIndicator } from "react-native";
import { Text, Card, Button } from "heroui-native";
import { authClient } from "@/utils/auth";
import { useState } from "react";

export default function Dashboard() {
  const { data: session } = authClient.useSession();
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
        <Text className="text-slate-500 text-center">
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
