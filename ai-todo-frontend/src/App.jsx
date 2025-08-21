import { useState, useEffect, useRef } from "react";
import Message from "./Message";
import { sendMessageToAgent } from "./api/api";

function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim()) return;
    
    const userMessage = input.trim();
    const currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    setMessages(prevMessages => [...prevMessages, { 
      from: "user", 
      text: userMessage, 
      timestamp: currentTime 
    }]);
    setInput("");

    try {
      const reply = await sendMessageToAgent(userMessage);
      const replyTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      setMessages((prevMessages) => [...prevMessages, { 
        from: "agent", 
        text: reply, 
        timestamp: replyTime 
      }]);
    } catch (error) {
      const errorTime = new Date().toLocaleTimeString();
      setMessages((prevMessages) => [...prevMessages, { 
        from: "agent", 
        text: "Sorry, I'm having trouble connecting to the server. Please try again.",
        timestamp: errorTime
      }]);
    }
  };

  return (
    <div className="h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 animate-gradient">
      <div className="bg-white/80 backdrop-blur-xl h-full w-full flex flex-col overflow-hidden">
        <header className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white px-4 md:px-6 py-3 md:py-4 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-400/20 via-indigo-400/20 to-purple-400/20 animate-pulse-slow"></div>
          <div className="relative z-10">
            <h1 className="text-lg md:text-xl font-bold mb-1 animate-fade-in">✨ Todo Assistant</h1>
            <p className="text-blue-100 text-xs md:text-sm animate-fade-in-delay">Keep track of your tasks</p>
          </div>
        </header>
        
        <div className="flex-1 p-3 md:p-4 overflow-y-auto bg-gradient-to-b from-white/40 to-blue-50/40 backdrop-blur-sm flex flex-col gap-3">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center animate-fade-in-up">
              <div className="text-4xl md:text-5xl mb-4 animate-bounce-gentle">📝</div>
              <p className="text-base md:text-lg font-semibold mb-2 text-gray-700 animate-fade-in-delay">Welcome to your Todo Assistant!</p>
              <p className="text-xs md:text-sm text-gray-600 px-4 animate-fade-in-delay-2">Say "hello" to get started, or try adding a task</p>
              <div className="mt-4 flex flex-col sm:flex-row gap-2 animate-fade-in-delay-3">
                <div className="px-3 py-1.5 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">Try: "Add buy milk"</div>
                <div className="px-3 py-1.5 bg-indigo-100 text-indigo-700 rounded-full text-xs font-medium">Try: "Show my tasks"</div>
              </div>
            </div>
          ) : (
            <>
              {messages.map((m, i) => (
                <Message 
                  key={i} 
                  from={m.from} 
                  text={m.text} 
                  index={i}
                  timestamp={m.timestamp}
                />
              ))}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>
        
        <div className="p-3 md:p-4 bg-white/80 backdrop-blur-xl border-t border-white/30 flex gap-2 md:gap-3 items-center">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="flex-1 px-3 md:px-4 py-2 md:py-2.5 border-2 border-blue-200 rounded-xl text-sm bg-white/70 backdrop-blur-sm focus:border-indigo-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 transition-all duration-300 placeholder-gray-500 shadow-sm hover:shadow-md"
            placeholder="Type your message..."
            onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
          />
          <button 
            onClick={sendMessage}
            className="px-3 md:px-4 py-2 md:py-2.5 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 text-white rounded-xl hover:from-blue-600 hover:via-indigo-600 hover:to-purple-600 hover:scale-105 hover:shadow-xl transition-all duration-300 flex items-center justify-center min-w-[40px] md:min-w-[44px] shadow-lg transform active:scale-95"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M22 2L11 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

export default App;
