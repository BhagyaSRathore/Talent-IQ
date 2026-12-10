import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // Code splitting configuration
    rollupOptions: {
      output: {
        manualChunks: {
          // React core
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          
          // Authentication
          'clerk': ['@clerk/clerk-react'],
          
          // Code editor (large dependency)
          'monaco': ['@monaco-editor/react'],
          
          // Stream SDK (video/chat)
          'stream-video': ['@stream-io/video-react-sdk'],
          'stream-chat': ['stream-chat', 'stream-chat-react'],
          
          // Socket.io and Yjs
          'realtime': ['socket.io-client', 'yjs', 'y-websocket', 'y-monaco'],
          
          // UI utilities
          'ui-libs': ['lucide-react', 'axios'],
        },
      },
    },
    // Chunk size warnings
    chunkSizeWarningLimit: 1000, // 1000 KB
    
    // Source maps for production debugging (optional)
    sourcemap: false,
    
    // Minification
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true, // Remove console.logs in production
        drop_debugger: true,
      },
    },
  },
  
  // Optimize dependencies
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-router-dom',
      '@clerk/clerk-react',
      'socket.io-client',
    ],
  },
})
