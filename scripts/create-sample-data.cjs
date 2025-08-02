const fs = require('fs-extra');
require('dotenv').config();

async function createSampleData() {
  console.log('🛠️  Creating sample documentation data...');
  
  // Create sample vector store for testing
  const sampleChunks = [
    {
      id: 'expo-image-component',
      content: `# Image Component

The Image component displays images from local files, the network, or base64 encoded data.

## Basic Usage

\`\`\`jsx
import { Image } from 'expo-image';

export default function App() {
  return (
    <Image
      source="https://picsum.photos/200/300"
      style={{ width: 200, height: 300 }}
    />
  );
}
\`\`\`

## Props

- \`source\`: Image source (string, number, or object)
- \`style\`: Style object for the image
- \`contentFit\`: How the image should be resized to fit its container
- \`placeholder\`: Placeholder image while loading

## Advanced Features

The Image component supports advanced features like:
- Progressive loading
- Blurhash placeholders  
- SVG support
- Caching
- Transitions`,
      metadata: {
        source: 'expo-repository',
        path: 'components/image.md',
        type: 'markdown',
        title: 'Image Component',
        url: 'https://github.com/expo/expo/blob/main/docs/components/image.md'
      },
      embedding: Array(768).fill(0).map(() => Math.random() - 0.5) // Mock embedding for Gemini (768 dimensions)
    },
    {
      id: 'expo-router-basics',
      content: `# Expo Router

Expo Router is a file-based router for React Native and web applications.

## Getting Started

1. Install Expo Router:
\`\`\`bash
npx expo install expo-router
\`\`\`

2. Update your app.json:
\`\`\`json
{
  "expo": {
    "scheme": "your-app-scheme"
  }
}
\`\`\`

3. Create your first route:
\`\`\`jsx
// app/index.js
import { View, Text } from 'react-native';

export default function Home() {
  return (
    <View>
      <Text>Welcome to Expo Router!</Text>
    </View>
  );
}
\`\`\`

## Navigation

Use the Link component for navigation:
\`\`\`jsx
import { Link } from 'expo-router';

<Link href="/profile">Go to Profile</Link>
\`\`\`

Or programmatic navigation:
\`\`\`jsx
import { router } from 'expo-router';

router.push('/profile');
\`\`\``,
      metadata: {
        source: 'expo-repository',
        path: 'guides/router.md',
        type: 'markdown',
        title: 'Expo Router',
        url: 'https://github.com/expo/expo/blob/main/docs/guides/router.md'
      },
      embedding: Array(768).fill(0).map(() => Math.random() - 0.5) // Mock embedding for Gemini (768 dimensions)
    },
    {
      id: 'expo-camera-api',
      content: `# Camera API

The Camera API provides access to the device's front and back camera.

## Installation

\`\`\`bash
npx expo install expo-camera
\`\`\`

## Permissions

Request camera permissions before using:
\`\`\`jsx
import { Camera } from 'expo-camera';

const [permission, requestPermission] = Camera.useCameraPermissions();

if (!permission) {
  return <View />;
}

if (!permission.granted) {
  return (
    <View>
      <Text>We need your permission to show the camera</Text>
      <Button onPress={requestPermission} title="grant permission" />
    </View>
  );
}
\`\`\`

## Basic Usage

\`\`\`jsx
import { Camera, CameraType } from 'expo-camera';

export default function CameraScreen() {
  const [type, setType] = useState(CameraType.back);

  return (
    <Camera style={styles.camera} type={type}>
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={styles.button}
          onPress={() => {
            setType(current => 
              current === CameraType.back 
                ? CameraType.front 
                : CameraType.back
            );
          }}>
          <Text style={styles.text}> Flip </Text>
        </TouchableOpacity>
      </View>
    </Camera>
  );
}
\`\`\`

## Taking Pictures

\`\`\`jsx
const takePicture = async () => {
  if (cameraRef.current) {
    const photo = await cameraRef.current.takePictureAsync();
    console.log(photo.uri);
  }
};
\`\`\``,
      metadata: {
        source: 'expo-repository',
        path: 'api/camera.md',
        type: 'markdown',
        title: 'Camera API',
        url: 'https://github.com/expo/expo/blob/main/docs/api/camera.md'
      },
      embedding: Array(768).fill(0).map(() => Math.random() - 0.5) // Mock embedding for Gemini (768 dimensions)
    }
  ];

  const vectorStore = {
    chunks: sampleChunks,
    metadata: {
      createdAt: new Date().toISOString(),
      totalDocuments: sampleChunks.length,
      version: '1.0.0'
    }
  };

  const outputPath = process.env.VECTOR_DB_PATH || './data/vector_store.json';
  await fs.ensureDir('./data');
  await fs.writeJSON(outputPath, vectorStore, { spaces: 2 });

  console.log(`✅ Sample data created with ${sampleChunks.length} documents`);
  console.log(`📁 Saved to: ${outputPath}`);
}

if (require.main === module) {
  createSampleData().catch(console.error);
}

module.exports = { createSampleData };
