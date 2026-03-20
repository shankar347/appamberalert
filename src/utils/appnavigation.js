import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { useContext, useEffect, useState } from 'react';
import SplashScreen from '../screens/landingscreen';
import LoginScreen from '../screens/login';
import RegisterScreen from '../screens/signup';
import Policesignup from '../screens/policesignup';
import WelcomeScreen from '../screens/welcome';
import HomeScreen, { PoliceAlertDetails } from '../screens/home';
import Profile from '../screens/profile';
import UserHome from '../screens/userHome';
import MapScreen from '../screens/mapscreen';
import AlertDetails from '../screens/AlertDetails';
import Reports from '../screens/userreports';
import PoliceHome from '../screens/home';
import { AuthContext } from '../context/AuthContext';
import PoliceReports from '../screens/policereport';
import AlertDetailsReport from '../screens/reportalertdetails';

const Stack = createNativeStackNavigator();

const Appnavigation = () => {
  const { user, loading: authLoading } = useContext(AuthContext);
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    // Minimum splash screen display time (4 seconds)
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 4000);

    return () => clearTimeout(timer);
  }, []);

  // Show splash if either auth is loading OR minimum display time hasn't passed
  if (authLoading || showSplash) {
    return <SplashScreen />;
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!user ? (
        <>
          <Stack.Screen name="Welcome" component={WelcomeScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
          <Stack.Screen name="PoliceRegister" component={Policesignup} />
        </>
      ) : user.role === 'police' ? (
        <>
          <Stack.Screen name="PoliceHome" component={PoliceHome} />
          <Stack.Screen
            name="PoliceAlertDetails"
            component={PoliceAlertDetails}
          />
          <Stack.Screen name="Reports" component={PoliceReports} />
          <Stack.Screen
            name="AlertDetailsReport"
            component={AlertDetailsReport}
          />
          <Stack.Screen name="Profile" component={Profile} />
          <Stack.Screen name="MapScreen" component={MapScreen} />
        </>
      ) : (
        <>
          <Stack.Screen name="UserHome" component={UserHome} />
          <Stack.Screen name="AlertDetails" component={AlertDetails} />
          <Stack.Screen name="MyReports" component={Reports} />
          <Stack.Screen name="Profile" component={Profile} />
          <Stack.Screen name="MapScreen" component={MapScreen} />
        </>
      )}
    </Stack.Navigator>
  );
};

export default Appnavigation;
