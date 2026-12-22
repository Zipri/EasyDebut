import React, { useState } from "react";
import { StatusBar } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { Home } from "./src/Home";
import { bg } from "./src/ui";
import { Appearance, defaults } from "./src/theme";
export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor={bg} />
      <SafeAreaView style={{ flex: 1, backgroundColor: bg }}>
        <Root />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
function Root() {
  const [theme, change] = useState(defaults);
  return (
    <Appearance.Provider value={theme}>
      <Home theme={theme} change={change} />
    </Appearance.Provider>
  );
}
