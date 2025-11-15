import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  AccessibilityInfo,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Speech from 'expo-speech';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../store/authStore';

export default function HomeScreen() {
  const router = useRouter();
  const { userId, initializeUser } = useAppStore();
  const { isAuthenticated, isLoading, loadStoredAuth, user } = useAuthStore();
  const [screenReaderEnabled, setScreenReaderEnabled] = useState(false);

  useEffect(() => {
    // Load stored authentication
    loadStoredAuth();
    
    // Initialize user
    initializeUser();

    // Check screen reader status
    AccessibilityInfo.isScreenReaderEnabled().then((enabled) => {
      setScreenReaderEnabled(enabled);
      if (enabled) {
        speak('Welcome to Accessibility Navigation App. Tap anywhere on screen to hear options.');
      }
    });

    // Announce on mount
    speak('Home screen. Navigation buttons available.');
  }, []);

  useEffect(() => {
    // Redirect to login if not authenticated after loading
    if (!isLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isLoading, isAuthenticated]);

  const speak = (text: string) => {
    Speech.speak(text, {
      language: 'en',
      pitch: 1.0,
      rate: 0.9,
    });
  };

  const handleSetup = () => {
    speak('Opening setup. Configure your rooms and locations.');
    router.push('/setup');
  };

  const handleNavigation = () => {
    speak('Opening navigation. Get directions to your saved locations.');
    router.push('/navigation');
  };

  const handleCamera = () => {
    speak('Opening camera for object detection.');
    router.push('/camera');
  };

  const handleVoice = () => {
    speak('Opening voice commands. You can ask questions or request directions.');
    router.push('/voice');
  };

  const handleBlueprint = () => {
    speak('Opening blueprint upload. Upload your floor plans.');
    router.push('/blueprint');
  };

  const handleTaskGuide = () => {
    speak('Opening task guidance. Get step-by-step help with tasks.');
    router.push('/task-guide');
  };

  const handleLogout = async () => {
    const { logout } = useAuthStore.getState();
    await logout();
    speak('Logged out successfully.');
    router.replace('/login');
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4CAF50" />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  if (!isAuthenticated) {
    return null; // Will redirect to login
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Ionicons name="accessibility" size={80} color="#4CAF50" />
          <Text style={styles.title} accessibilityRole="header">
            Accessibility Navigator
          </Text>
          <Text style={styles.subtitle} accessible={true}>
            Welcome, {user?.name || 'User'}!
          </Text>
        </View>

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.button, styles.setupButton]}
            onPress={handleSetup}
            accessible={true}
            accessibilityLabel="Setup rooms and locations"
            accessibilityHint="Double tap to configure your indoor map"
            accessibilityRole="button"
          >
            <Ionicons name="map" size={48} color="#fff" />
            <Text style={styles.buttonText}>Setup Map</Text>
            <Text style={styles.buttonSubtext}>Configure rooms & locations</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.blueprintButton]}
            onPress={handleBlueprint}
            accessible={true}
            accessibilityLabel="Upload blueprint"
            accessibilityHint="Double tap to upload floor plans"
            accessibilityRole="button"
          >
            <Ionicons name="document-attach" size={48} color="#fff" />
            <Text style={styles.buttonText}>Upload Blueprint</Text>
            <Text style={styles.buttonSubtext}>AI-powered floor plan analysis</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.navigationButton]}
            onPress={handleNavigation}
            accessible={true}
            accessibilityLabel="Navigate to location"
            accessibilityHint="Double tap to get directions"
            accessibilityRole="button"
          >
            <Ionicons name="navigate" size={48} color="#fff" />
            <Text style={styles.buttonText}>Navigate</Text>
            <Text style={styles.buttonSubtext}>Get voice-guided directions</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.cameraButton]}
            onPress={handleCamera}
            accessible={true}
            accessibilityLabel="Object detection camera"
            accessibilityHint="Double tap to identify objects and obstacles"
            accessibilityRole="button"
          >
            <Ionicons name="camera" size={48} color="#fff" />
            <Text style={styles.buttonText}>Detect Objects</Text>
            <Text style={styles.buttonSubtext}>Identify obstacles with AI</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.taskButton]}
            onPress={handleTaskGuide}
            accessible={true}
            accessibilityLabel="Task guidance"
            accessibilityHint="Double tap to get step-by-step task help"
            accessibilityRole="button"
          >
            <Ionicons name="list" size={48} color="#fff" />
            <Text style={styles.buttonText}>Task Guidance</Text>
            <Text style={styles.buttonSubtext}>Step-by-step task instructions</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.voiceButton]}
            onPress={handleVoice}
            accessible={true}
            accessibilityLabel="Voice commands"
            accessibilityHint="Double tap to use voice commands"
            accessibilityRole="button"
          >
            <Ionicons name="mic" size={48} color="#fff" />
            <Text style={styles.buttonText}>Voice Commands</Text>
            <Text style={styles.buttonSubtext}>Ask questions or get help</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText} accessible={true}>
            Screen Reader: {screenReaderEnabled ? 'Enabled' : 'Disabled'}
          </Text>
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleLogout}
            accessible={true}
            accessibilityLabel="Logout"
          >
            <Ionicons name="log-out" size={20} color="#ff4444" />
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#fff',
    marginTop: 16,
    fontSize: 16,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginVertical: 30,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 16,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#bbb',
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  buttonContainer: {
    flex: 1,
    justifyContent: 'center',
    gap: 16,
  },
  button: {
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    minHeight: 120,
    justifyContent: 'center',
  },
  setupButton: {
    backgroundColor: '#2196F3',
  },
  blueprintButton: {
    backgroundColor: '#673AB7',
  },
  navigationButton: {
    backgroundColor: '#4CAF50',
  },
  cameraButton: {
    backgroundColor: '#FF9800',
  },
  taskButton: {
    backgroundColor: '#00BCD4',
  },
  voiceButton: {
    backgroundColor: '#9C27B0',
  },
  buttonText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 8,
  },
  buttonSubtext: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.9,
    marginTop: 4,
    textAlign: 'center',
  },
  footer: {
    marginTop: 24,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: '#888',
    marginBottom: 16,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#2a2a2a',
  },
  logoutText: {
    color: '#ff4444',
    fontSize: 16,
  },
});
