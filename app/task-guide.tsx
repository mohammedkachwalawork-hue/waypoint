import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, Camera } from 'expo-camera';
import { useRouter } from 'expo-router';
import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../store/authStore';
import axios from 'axios';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function TaskGuideScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [taskDescription, setTaskDescription] = useState('');
  const [currentStep, setCurrentStep] = useState(0);
  const [guidance, setGuidance] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const cameraRef = useRef<any>(null);
  const scrollViewRef = useRef<ScrollView>(null);

  useEffect(() => {
    (async () => {
      const { status } = await Camera.requestCameraPermissionsAsync();
      setHasPermission(status === 'granted');
    })();
    
    Speech.speak('Task guidance screen. Describe your task to get step-by-step help.');
  }, []);

  const startTask = async () => {
    if (!taskDescription.trim()) {
      Alert.alert('Error', 'Please describe the task you want to perform');
      return;
    }

    setLoading(true);
    Speech.speak('Starting task guidance. Please wait.');

    try {
      let imageBase64 = undefined;
      
      if (showCamera && cameraRef.current) {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.7,
          base64: true,
        });
        imageBase64 = photo.base64;
      }

      const response = await axios.post(`${API_URL}/api/task-guidance`, {
        user_id: user?.id,
        task_description: taskDescription,
        image_base64: imageBase64,
        current_step: 0,
      });

      setGuidance(response.data.guidance);
      setCurrentStep(1);
      
      Speech.speak(response.data.guidance, {
        language: 'en',
        pitch: 1.0,
        rate: 0.8,
      });
      
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to get guidance');
      Speech.speak('Failed to get task guidance. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getNextStep = async () => {
    if (!user?.id) return;
    
    setLoading(true);
    Speech.speak('Getting next step.');

    try {
      let imageBase64 = undefined;
      
      if (showCamera && cameraRef.current) {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.7,
          base64: true,
        });
        imageBase64 = photo.base64;
      }

      const response = await axios.post(`${API_URL}/api/task-guidance`, {
        user_id: user.id,
        task_description: taskDescription,
        image_base64: imageBase64,
        current_step: currentStep,
      });

      setGuidance(response.data.guidance);
      setCurrentStep(currentStep + 1);
      
      Speech.speak(response.data.guidance, {
        language: 'en',
        pitch: 1.0,
        rate: 0.8,
      });
      
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to get next step');
      Speech.speak('Failed to get next step.');
    } finally {
      setLoading(false);
    }
  };

  const repeatGuidance = () => {
    if (guidance) {
      Speech.speak(guidance, {
        language: 'en',
        pitch: 1.0,
        rate: 0.8,
      });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const resetTask = () => {
    setTaskDescription('');
    setCurrentStep(0);
    setGuidance(null);
    Speech.speak('Task reset. Ready for new task.');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          accessible={true}
          accessibilityLabel="Go back"
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.title}>Task Guidance</Text>
      </View>

      <ScrollView ref={scrollViewRef} style={styles.content} contentContainerStyle={styles.scrollContent}>
        {currentStep === 0 ? (
          <View style={styles.setupSection}>
            <Text style={styles.label}>What task would you like help with?</Text>
            <TextInput
              style={styles.textArea}
              placeholder="E.g., I want to boil milk, make tea, find my keys..."
              placeholderTextColor="#888"
              value={taskDescription}
              onChangeText={setTaskDescription}
              multiline
              numberOfLines={4}
              accessible={true}
              accessibilityLabel="Task description input"
            />

            <View style={styles.cameraToggle}>
              <Text style={styles.toggleLabel}>Use camera for visual context?</Text>
              <TouchableOpacity
                style={[styles.toggleButton, showCamera && styles.toggleButtonActive]}
                onPress={() => setShowCamera(!showCamera)}
                accessible={true}
                accessibilityLabel="Toggle camera"
              >
                <Ionicons
                  name={showCamera ? 'camera' : 'camera-outline'}
                  size={24}
                  color={showCamera ? '#4CAF50' : '#888'}
                />
                <Text style={[styles.toggleText, showCamera && styles.toggleTextActive]}>
                  {showCamera ? 'Camera On' : 'Camera Off'}
                </Text>
              </TouchableOpacity>
            </View>

            {showCamera && hasPermission && (
              <View style={styles.cameraContainer}>
                <CameraView ref={cameraRef} style={styles.camera} facing="back" />
              </View>
            )}

            <TouchableOpacity
              style={styles.startButton}
              onPress={startTask}
              disabled={loading || !taskDescription.trim()}
              accessible={true}
              accessibilityLabel="Start task guidance"
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Ionicons name="play" size={24} color="#fff" />
                  <Text style={styles.startButtonText}>Start Task</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.guidanceSection}>
            <View style={styles.taskHeader}>
              <Text style={styles.taskTitle}>{taskDescription}</Text>
              <Text style={styles.stepIndicator}>Step {currentStep}</Text>
            </View>

            {guidance && (
              <View style={styles.guidanceCard}>
                <Ionicons name="bulb" size={32} color="#4CAF50" />
                <Text style={styles.guidanceText}>{guidance}</Text>
              </View>
            )}

            <View style={styles.controlButtons}>
              <TouchableOpacity
                style={styles.controlButton}
                onPress={repeatGuidance}
                accessible={true}
                accessibilityLabel="Repeat instructions"
              >
                <Ionicons name="volume-high" size={24} color="#fff" />
                <Text style={styles.controlButtonText}>Repeat</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.controlButton, styles.nextButton]}
                onPress={getNextStep}
                disabled={loading}
                accessible={true}
                accessibilityLabel="Next step"
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Ionicons name="arrow-forward" size={24} color="#fff" />
                    <Text style={styles.controlButtonText}>Next Step</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.resetButton}
              onPress={resetTask}
              accessible={true}
              accessibilityLabel="Reset and start new task"
            >
              <Text style={styles.resetButtonText}>Start New Task</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#2a2a2a',
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginLeft: 16,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  setupSection: {
    flex: 1,
  },
  label: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 12,
  },
  textArea: {
    backgroundColor: '#2a2a2a',
    color: '#fff',
    padding: 16,
    borderRadius: 12,
    fontSize: 16,
    minHeight: 120,
    textAlignVertical: 'top',
    borderWidth: 2,
    borderColor: '#333',
  },
  cameraToggle: {
    marginTop: 24,
    marginBottom: 16,
  },
  toggleLabel: {
    fontSize: 16,
    color: '#fff',
    marginBottom: 12,
  },
  toggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    padding: 16,
    borderRadius: 12,
    gap: 12,
    borderWidth: 2,
    borderColor: '#333',
  },
  toggleButtonActive: {
    borderColor: '#4CAF50',
  },
  toggleText: {
    fontSize: 16,
    color: '#888',
  },
  toggleTextActive: {
    color: '#4CAF50',
    fontWeight: 'bold',
  },
  cameraContainer: {
    height: 200,
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 16,
  },
  camera: {
    flex: 1,
  },
  startButton: {
    flexDirection: 'row',
    backgroundColor: '#4CAF50',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
    gap: 12,
  },
  startButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  guidanceSection: {
    flex: 1,
  },
  taskHeader: {
    backgroundColor: '#2a2a2a',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  taskTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  stepIndicator: {
    fontSize: 14,
    color: '#4CAF50',
  },
  guidanceCard: {
    backgroundColor: '#2a2a2a',
    padding: 20,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#4CAF50',
    marginBottom: 24,
  },
  guidanceText: {
    fontSize: 16,
    color: '#fff',
    lineHeight: 24,
    marginTop: 12,
  },
  controlButtons: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  controlButton: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#FF9800',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  nextButton: {
    backgroundColor: '#4CAF50',
  },
  controlButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  resetButton: {
    backgroundColor: '#2a2a2a',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#333',
  },
  resetButtonText: {
    color: '#888',
    fontSize: 16,
  },
});
