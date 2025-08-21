import { useState, useEffect } from "react";
import "./App.css";

function Message({ from, text, index, timestamp }) {
  const [isNewMessage, setIsNewMessage] = useState(true);
  
  useEffect(() => {
    const timer = setTimeout(() => setIsNewMessage(false), 300);
    return () => clearTimeout(timer);
  }, [index]);

  return (
    <div className={`max-w-[90%] md:max-w-[80%] mb-3 transition-all duration-500 transform ${
      isNewMessage ? "animate-slide-in opacity-0 translate-y-4" : "opacity-100 translate-y-0"
    } ${
      from === "user" 
        ? "self-end bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 text-white rounded-xl rounded-br-md px-3 md:px-4 py-2.5 md:py-3 shadow-lg hover:shadow-xl hover:scale-[1.02] backdrop-blur-sm" 
        : "self-start bg-white/90 backdrop-blur-sm border border-blue-200 rounded-xl rounded-bl-md px-3 md:px-4 py-2.5 md:py-3 shadow-sm hover:shadow-md hover:scale-[1.01] transition-all duration-300"
    }`}>
      
      <div className={`text-xs md:text-sm leading-relaxed break-words whitespace-pre-line ${
        from === "user" ? "text-white" : "text-gray-800"
      }`}>
        {from === "user" ? text : <><span className="font-semibold">Agent:</span> {text}</>}
      </div>
      
      {timestamp && (
        <div className={`text-xs opacity-60 mt-0.5 ${
          from === "user" 
            ? "text-white/80 text-right" 
            : "text-gray-500 text-left"
        }`}>
          {timestamp}
        </div>
      )}
    </div>
  );
}

export default Message;
