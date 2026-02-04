import './App.css'
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./queryClient";
import JsonPlaceholderPhotos from './JsonPlaceholderPhotos';

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <JsonPlaceholderPhotos />
    </QueryClientProvider>
  )
}

export default App
