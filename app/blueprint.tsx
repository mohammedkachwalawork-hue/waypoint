import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Speech from 'expo-speech';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../store/authStore';
import axios from 'axios';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function BlueprintScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [blueprints, setBlueprints] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    Speech.speak('Blueprint screen. Upload and manage your floor plans.');
    loadBlueprints();
  }, []);

  const loadBlueprints = async () => {
    if (!user?.id) return;
    
    setLoading(true);
    try {
      const response = await axios.get(`${API_URL}/api/blueprints/${user.id}`);
      setBlueprints(response.data);
    } catch (error) {
      console.error('Failed to load blueprints:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled && result.assets[0].base64) {
      uploadBlueprint(result.assets[0].base64, 'image', 'Blueprint Image');
    }
  };

  const handleDocumentUpload = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['image/*', 'application/pdf'],
      copyToCacheDirectory: true,
    });

    if (!result.canceled && result.assets[0]) {
      // Convert to base64
      const response = await fetch(result.assets[0].uri);
      const blob = await response.blob();
      const reader = new FileReader();
      
      reader.onloadend = () => {
        const base64 = (reader.result as string).split(',')[1];
        const fileType = result.assets[0].mimeType?.includes('pdf') ? 'pdf' : 'image';
        uploadBlueprint(base64, fileType, result.assets[0].name || 'Blueprint');
      };
      
      reader.readAsDataURL(blob);
    }
  };

  const uploadBlueprint = async (base64: string, fileType: string, name: string) => {
    if (!user?.id) return;
    
    setUploading(true);
    Speech.speak('Uploading and analyzing blueprint. Please wait.');
    
    try {
      const response = await axios.post(`${API_URL}/api/blueprints`, {
        user_id: user.id,
        name: name,
        image_base64: base64,
        file_type: fileType,
        auto_extract: true,
      });
      
      Speech.speak('Blueprint uploaded successfully. AI analysis complete.');
      Alert.alert('Success', 'Blueprint uploaded and analyzed!');
      loadBlueprints();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Upload failed');
      Speech.speak('Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (blueprintId: string) => {
    Alert.alert(
      'Delete Blueprint',
      'Are you sure you want to delete this blueprint?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await axios.delete(`${API_URL}/api/blueprints/${blueprintId}`);
              Speech.speak('Blueprint deleted');
              loadBlueprints();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete blueprint');
            }
          },
        },
      ]
    );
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
        <Text style={styles.title}>Blueprints</Text>
      </View>

      <View style={styles.uploadSection}>
        <Text style={styles.sectionTitle}>Upload Floor Plan</Text>
        <View style={styles.uploadButtons}>
          <TouchableOpacity
            style={styles.uploadButton}
            onPress={handleImageUpload}
            disabled={uploading}
            accessible={true}
            accessibilityLabel="Upload image"
          >
            <Ionicons name="image" size={32} color="#fff" />
            <Text style={styles.uploadButtonText}>Image</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.uploadButton}
            onPress={handleDocumentUpload}
            disabled={uploading}
            accessible={true}
            accessibilityLabel="Upload document"
          >
            <Ionicons name="document" size={32} color="#fff" />
            <Text style={styles.uploadButtonText}>PDF</Text>
          </TouchableOpacity>
        </View>

        {uploading && (
          <View style={styles.uploadingContainer}>
            <ActivityIndicator size="large" color="#4CAF50" />
            <Text style={styles.uploadingText}>Analyzing blueprint with AI...</Text>
          </View>
        )}
      </View>

      <ScrollView style={styles.content}>
        <Text style={styles.sectionTitle}>Your Blueprints ({blueprints.length})</Text>
        
        {loading && <ActivityIndicator size="large" color="#4CAF50" style={styles.loader} />}
        
        {blueprints.map((blueprint) => (
          <View key={blueprint.id} style={styles.blueprintCard}>
            <View style={styles.blueprintHeader}>
              <View style={styles.blueprintInfo}>
                <Text style={styles.blueprintName}>{blueprint.name}</Text>
                <Text style={styles.blueprintType}>
                  Type: {blueprint.file_type.toUpperCase()}
                </Text>
                {blueprint.extracted_rooms && blueprint.extracted_rooms.length > 0 && (
                  <Text style={styles.extractedInfo}>
                    AI Analysis Available
                  </Text>
                )}
              </View>
              <TouchableOpacity
                onPress={() => handleDelete(blueprint.id)}
                accessible={true}
                accessibilityLabel="Delete blueprint"
              >
                <Ionicons name="trash" size={24} color="#ff4444" />
              </TouchableOpacity>
            </View>
            
            {blueprint.extracted_rooms && blueprint.extracted_rooms.length > 0 && (
              <View style={styles.analysisSection}>
                <Text style={styles.analysisTitle}>AI Analysis:</Text>
                <Text style={styles.analysisText} numberOfLines={4}>
                  {blueprint.extracted_rooms[0].analysis}
                </Text>
              </View>
            )}
          </View>
        ))}
        
        {blueprints.length === 0 && !loading && (
          <View style={styles.emptyState}>
            <Ionicons name="map-outline" size={64} color="#888" />
            <Text style={styles.emptyText}>No blueprints uploaded yet</Text>
            <Text style={styles.emptySubtext}>Upload a floor plan to get started</Text>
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
  uploadSection: {
    padding: 16,
    backgroundColor: '#2a2a2a',
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16,
  },
  uploadButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  uploadButton: {
    flex: 1,
    backgroundColor: '#4CAF50',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    gap: 8,
  },
  uploadButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  uploadingContainer: {
    marginTop: 16,
    alignItems: 'center',
  },
  uploadingText: {
    color: '#4CAF50',
    marginTop: 8,
    fontSize: 14,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  loader: {
    marginVertical: 20,
  },
  blueprintCard: {
    backgroundColor: '#2a2a2a',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#4CAF50',
  },
  blueprintHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  blueprintInfo: {
    flex: 1,
  },
  blueprintName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  blueprintType: {
    fontSize: 14,
    color: '#888',
    marginBottom: 4,
  },
  extractedInfo: {
    fontSize: 12,
    color: '#4CAF50',
    marginTop: 4,
  },
  analysisSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  analysisTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginBottom: 8,
  },
  analysisText: {
    fontSize: 14,
    color: '#ccc',
    lineHeight: 20,
  },
  emptyState: {
    alignItems: 'center',
    marginTop: 60,
  },
  emptyText: {
    fontSize: 20,
    color: '#888',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
  },
});
