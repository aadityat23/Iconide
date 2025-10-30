import { useState, useCallback, useRef } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useEditorStore } from '@/store/editor-store';

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp?: Date;
}

export function useAiChat(projectId?: number) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: "Hi! I'm your AI coding assistant. I can help you with code completion, debugging, explanations, and generating new code. What would you like to work on?",
      timestamp: new Date()
    }
  ]);

  // Use a ref to avoid stale closure in streaming
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  // Load existing conversation
  const { data: conversation } = useQuery<{ messages: ChatMessage[] }>({
    queryKey: ['/api/ai/conversation', projectId],
    enabled: !!projectId,
  });

  // Update messages when conversation loads
  useState(() => {
    if (conversation?.messages && conversation.messages.length > 0) {
      setMessages(conversation.messages.map((msg: ChatMessage) => ({
        ...msg,
        timestamp: new Date()
      })));
    }
  });

  // Set OpenAI API key in localStorage for all AI requests
  if (typeof window !== 'undefined') {
    localStorage.setItem('ai-api-key', 'YOUR_OPENAI_API_KEY_HERE'); // Replace with your actual OpenAI API key
  }

  const { createFile, updateFileContent, openFile } = useEditorStore.getState();

  // Helper: decide if prompt is a project creation
  function isProjectCreationPrompt(prompt: string) {
    const keywords = [
      'create app', 'create project', 'build app', 'build project',
      'scaffold', 'generate app', 'generate project', 'start a', 'setup a', 'make a', 'new app', 'new project', 'webpage', 'website', 'landing page', 'dashboard'
    ];
    return keywords.some(kw => prompt.toLowerCase().includes(kw));
  }

  const chatMutation = useMutation({
    mutationFn: async ({ message, context }: { message: string; context?: string }) => {
      const apiKey = localStorage.getItem('ai-api-key') || '';
      const provider = localStorage.getItem('ai-provider') || 'openai';
      const model = localStorage.getItem('ai-model') || 'gpt-4o';
      // Use CrewAI for project creation prompts, Gemini for others
      let response;
      if (isProjectCreationPrompt(message)) {
        response = await apiRequest('POST', '/api/ai/generate', {
          prompt: message,
          context,
          apiKey,
          provider,
          model
        });
      } else {
        response = await apiRequest('POST', '/api/ai/gemini', {
          prompt: message,
          language: 'project',
          context,
          apiKey,
          provider,
          model
        });
      }
      return (response as Response).json();
    },
    onSuccess: (data: any, variables: { message: string }) => {
      console.log('AI response:', data);
      let actions = data.actions;
      // Try to parse stringified JSON if actions are missing
      if ((!actions || !Array.isArray(actions)) && typeof data.response === 'string') {
        try {
          const parsed = JSON.parse(data.response);
          if (Array.isArray(parsed.actions)) {
            actions = parsed.actions;
          }
        } catch (e) {
          // Not valid JSON, do nothing
        }
      }
      if (Array.isArray(actions) && actions.length > 0) {
        actions.forEach((action: any) => {
          if (action.type === 'create') {
            createFile(action.file);
            updateFileContent(action.file, action.content);
            openFile(action.file, action.content);
          }
        });
        setMessages(prev => [
          ...prev.slice(0, -1),
          { role: 'user', content: variables.message, timestamp: new Date() },
          { role: 'assistant', content: `✨ Project creation complete. ${actions.length} file(s) created.`, timestamp: new Date() }
        ]);
      } else {
        setMessages(prev => [
          ...prev.slice(0, -1),
          { role: 'user', content: variables.message, timestamp: new Date() },
          { role: 'assistant', content: 'AI did not return any file actions. Please try rephrasing your prompt.', timestamp: new Date() }
        ]);
      }
    }
  });

  const sendMessage = useCallback(async (message: string, context?: string) => {
    setMessages(prev => [...prev, { role: 'user', content: message, timestamp: new Date() }]);
    try {
      const apiKey = localStorage.getItem('ai-api-key') || '';
      const provider = localStorage.getItem('ai-provider') || 'openai';
      const model = localStorage.getItem('ai-model') || 'gpt-4o';
      let response;
      if (isProjectCreationPrompt(message)) {
        response = await apiRequest('POST', '/api/ai/generate', {
          prompt: message,
          context,
          apiKey,
          provider,
          model
        });
      } else {
        response = await apiRequest('POST', '/api/ai/gemini', {
          prompt: message,
          language: 'project',
          context,
          apiKey,
          provider,
          model
        });
      }
      const data = await (response as Response).json();
      let actions = data.actions;
      if ((!actions || !Array.isArray(actions)) && typeof data.response === 'string') {
        try {
          const parsed = JSON.parse(data.response);
          if (Array.isArray(parsed.actions)) {
            actions = parsed.actions;
          }
        } catch (e) {}
      }
      if (Array.isArray(actions) && actions.length > 0) {
        actions.forEach((action: any) => {
          if (action.type === 'create') {
            createFile(action.file);
            updateFileContent(action.file, action.content);
            openFile(action.file, action.content);
          }
        });
        setMessages(prev => [
          ...prev,
          { role: 'assistant', content: `✨ Project creation complete. ${actions.length} file(s) created.`, timestamp: new Date() }
        ]);
      } else {
        setMessages(prev => [
          ...prev,
          { role: 'assistant', content: 'AI did not return any file actions. Please try rephrasing your prompt.', timestamp: new Date() }
        ]);
      }
    } catch (err: any) {
      setMessages(prev => [...prev, { role: 'assistant', content: '❌ Error: ' + (err?.message || 'Unknown error'), timestamp: new Date() }]);
    }
  }, [projectId]);

  const generateCode = useMutation({
    mutationFn: async ({ prompt, language, context }: { prompt: string; language: string; context?: string }) => {
      console.log("Generating code with:", { prompt, language, context });
      const apiKey = localStorage.getItem('ai-api-key') || '';
      const provider = localStorage.getItem('ai-provider') || 'openai';
      const model = localStorage.getItem('ai-model') || 'gpt-4o';
      const response = await apiRequest('POST', '/api/ai/gemini', {
        prompt,
        language,
        context,
        apiKey,
        provider,
        model
      });
      const result = await (response as Response).json();
      console.log("Generated code result:", result);
      return result;
    },
    onError: (error) => {
      console.error("Generate code mutation error:", error);
    },
    onSuccess: (data) => {
      console.log("Generate code mutation success:", data);
    }
  });

  const explainCode = useMutation({
    mutationFn: async ({ code, language }: { code: string; language: string }) => {
      const apiKey = localStorage.getItem('ai-api-key') || '';
      const provider = localStorage.getItem('ai-provider') || 'openai';
      const model = localStorage.getItem('ai-model') || 'gpt-4o';
      const response = await apiRequest('POST', '/api/ai/gemini', {
        prompt: `Explain this code: ${code}`,
        language: 'project',
        context: `Code: ${code}`,
        apiKey,
        provider,
        model
      });
      return (response as Response).json();
    }
  });

  const debugCode = useMutation({
    mutationFn: async ({ code, language, error }: { code: string; language: string; error?: string }) => {
      const apiKey = localStorage.getItem('ai-api-key') || '';
      const provider = localStorage.getItem('ai-provider') || 'openai';
      const model = localStorage.getItem('ai-model') || 'gpt-4o';
      const response = await apiRequest('POST', '/api/ai/gemini', {
        prompt: `Debug this code: ${code}\nError: ${error}`,
        language: 'project',
        context: `Code: ${code}\nError: ${error}`,
        apiKey,
        provider,
        model
      });
      return (response as Response).json();
    }
  });

  const clearConversation = useCallback(() => {
    setMessages([
      {
        role: 'assistant',
        content: "Hi! I'm your AI coding assistant. I can help you with code completion, debugging, explanations, and generating new code. What would you like to work on?",
        timestamp: new Date()
      }
    ]);
  }, []);

  return {
    messages,
    sendMessage,
    generateCode,
    explainCode,
    debugCode,
    clearConversation,
    isLoading: chatMutation.isPending || generateCode.isPending || explainCode.isPending || debugCode.isPending,
    setMessages
  };
}
