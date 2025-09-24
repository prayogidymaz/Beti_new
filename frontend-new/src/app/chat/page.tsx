'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { 
  PaperAirplaneIcon,
  PhotoIcon,
  FaceSmileIcon,
  MagnifyingGlassIcon,
  EllipsisVerticalIcon
} from '@heroicons/react/24/outline';

interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  message: string;
  timestamp: string;
  type: 'text' | 'image';
  imageUrl?: string;
}

interface ChatRoom {
  id: string;
  sellerId: string;
  sellerName: string;
  sellerAvatar: string;
  sellerStore: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  isOnline: boolean;
}

export default function ChatPage() {
  const [chatRooms, setChatRooms] = useState<ChatRoom[]>([]);
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load data (currently empty - will be connected to API later)
  useEffect(() => {
    setTimeout(() => {
      setChatRooms([]);
      setMessages([]);
      setSelectedChat(null);
      setLoading(false);
    }, 500);
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = () => {
    if (!newMessage.trim() || !selectedChat) return;

    const message: ChatMessage = {
      id: Date.now().toString(),
      senderId: 'buyer',
      senderName: 'Anda',
      senderAvatar: '/images/default-avatar.svg',
      message: newMessage,
      timestamp: new Date().toLocaleTimeString('id-ID', { 
        hour: '2-digit', 
        minute: '2-digit' 
      }),
      type: 'text'
    };

    setMessages(prev => [...prev, message]);
    setNewMessage('');
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const filteredChatRooms = chatRooms.filter(room =>
    room.sellerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    room.sellerStore.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedChatRoom = chatRooms.find(room => room.id === selectedChat);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Memuat chat...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Chat</h1>
          <p className="mt-2 text-gray-600">Komunikasi dengan penjual</p>
        </div>

        <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-200px)] min-h-[600px]">
          {/* Chat List */}
          <div className="w-full lg:w-1/3 lg:min-w-[320px] lg:max-w-[400px]">
            <Card className="h-full flex flex-col">
              <CardHeader className="pb-3 flex-shrink-0">
                <CardTitle className="text-lg">Pesan</CardTitle>
                {/* Search */}
                <div className="relative mt-3">
                  <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Cari toko..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </CardHeader>
              <CardContent className="flex-1 overflow-y-auto p-0">
                {filteredChatRooms.length === 0 ? (
                  <div className="p-6 text-center">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <PaperAirplaneIcon className="h-8 w-8 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Belum Ada Chat</h3>
                    <p className="text-gray-500">Chat dengan penjual akan muncul di sini</p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {filteredChatRooms.map((room) => (
                      <button
                        key={room.id}
                        onClick={() => setSelectedChat(room.id)}
                        className={`w-full p-4 text-left hover:bg-gray-50 transition-colors border-b border-gray-100 ${
                          selectedChat === room.id ? 'bg-blue-50 border-blue-200' : ''
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <div className="relative flex-shrink-0">
                            <img
                              src={room.sellerAvatar}
                              alt={room.sellerName}
                              className="w-10 h-10 rounded-full"
                            />
                            {room.isOnline && (
                              <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <h3 className="font-medium text-gray-900 truncate">{room.sellerName}</h3>
                              <span className="text-xs text-gray-500 flex-shrink-0">{room.lastMessageTime}</span>
                            </div>
                            <p className="text-sm text-gray-500 truncate">{room.lastMessage}</p>
                          </div>
                          {room.unreadCount > 0 && (
                            <div className="bg-blue-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center flex-shrink-0">
                              {room.unreadCount}
                            </div>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 lg:min-w-0">
            {selectedChatRoom ? (
              <Card className="h-full flex flex-col">
                {/* Chat Header */}
                <CardHeader className="border-b flex-shrink-0">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3 min-w-0">
                      <div className="relative flex-shrink-0">
                        <img
                          src={selectedChatRoom.sellerAvatar}
                          alt={selectedChatRoom.sellerName}
                          className="w-10 h-10 rounded-full"
                        />
                        {selectedChatRoom.isOnline && (
                          <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-medium text-gray-900 truncate">{selectedChatRoom.sellerName}</h3>
                        <p className="text-sm text-gray-500">
                          {selectedChatRoom.isOnline ? 'Online' : 'Offline'}
                        </p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" className="flex-shrink-0">
                      <EllipsisVerticalIcon className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>

                {/* Messages */}
                <CardContent className="flex-1 overflow-y-auto p-4">
                  {messages.length === 0 ? (
                    <div className="flex items-center justify-center h-full">
                      <div className="text-center">
                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                          <PaperAirplaneIcon className="h-8 w-8 text-gray-400" />
                        </div>
                        <h3 className="text-lg font-medium text-gray-900 mb-2">Mulai Percakapan</h3>
                        <p className="text-gray-500">Kirim pesan pertama untuk memulai chat</p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {messages.map((message) => (
                        <div
                          key={message.id}
                          className={`flex ${message.senderId === 'buyer' ? 'justify-end' : 'justify-start'}`}
                        >
                          <div className={`flex items-end space-x-2 max-w-xs lg:max-w-md ${
                            message.senderId === 'buyer' ? 'flex-row-reverse space-x-reverse' : ''
                          }`}>
                            <img
                              src={message.senderAvatar}
                              alt={message.senderName}
                              className="w-6 h-6 rounded-full flex-shrink-0"
                            />
                            <div className={`px-4 py-2 rounded-lg ${
                              message.senderId === 'buyer'
                                ? 'bg-blue-600 text-white'
                                : 'bg-gray-100 text-gray-900'
                            }`}>
                              <p className="text-sm break-words">{message.message}</p>
                              <p className={`text-xs mt-1 ${
                                message.senderId === 'buyer' ? 'text-blue-100' : 'text-gray-500'
                              }`}>
                                {message.timestamp}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                      <div ref={messagesEndRef} />
                    </div>
                  )}
                </CardContent>

                {/* Message Input */}
                <div className="border-t p-4 flex-shrink-0">
                  <div className="flex items-end space-x-2">
                    <Button variant="outline" size="sm" className="flex-shrink-0">
                      <PhotoIcon className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm" className="flex-shrink-0">
                      <FaceSmileIcon className="h-4 w-4" />
                    </Button>
                    <div className="flex-1 min-w-0">
                      <textarea
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder="Ketik pesan..."
                        rows={1}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                      />
                    </div>
                    <Button onClick={handleSendMessage} disabled={!newMessage.trim()} className="flex-shrink-0">
                      <PaperAirplaneIcon className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            ) : (
              <Card className="h-full flex items-center justify-center">
                <CardContent className="text-center">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <PaperAirplaneIcon className="h-8 w-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Pilih Chat</h3>
                  <p className="text-gray-500">Pilih percakapan untuk mulai chat dengan penjual</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}