import { useState, useEffect } from "react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "@/hooks/use-toast";



interface ChatBotProps {
  role: "HR" | "Manager" | "Employee" | "Admin";
  userId: number; // pass employee or manager ID
}

interface ChatMessage {
  from: "bot" | "user";
  text: string;
  options?: string[];
}

const API_BASE = "http://127.0.0.1:5000/api/chat"; // Flask backend URL

const roleOptions = {
  HR: ["Total Employees", "Department List", "All Trainings", "Attendance Report"],
  Manager: ["Team Attendance", "Team Leaves", "Team Trainings", "Team Performance"],
  Employee: ["My Attendance", "My Leaves", "My Trainings", "My Reviews"],
  Admin: ["All Employees", "Departments", "Reports", "Settings"],
};

const ChatBot = ({ role, userId }: ChatBotProps) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  useEffect(() => {
    startChat();
  }, [role]);

  const startChat = () => {
    setMessages([
      {
        from: "bot",
        text: `Hi, I am your ${role} assistant. How can I help?`,
        options: roleOptions[role],
      },
    ]);
  };

  const handleOptionClick = async (option: string) => {
    // Add user message
    setMessages((prev) => [...prev, { from: "user", text: option }]);

    try {
      const res = await axios.post(
        API_BASE,
        { role, option },
        {
          headers: {
            "Manager-ID": role === "Manager" ? userId : undefined,
            "Employee-ID": role === "Employee" ? userId : undefined,
          },
        }
      );

      const botReply = res.data.reply || "No reply from bot";
      const botOptions = res.data.options || [];

      setMessages((prev) => [...prev, { from: "bot", text: botReply, options: botOptions }]);
    } catch (err: any) {
      toast({ title: "Failed to fetch chatbot response" });
    }
  };

  return (
    <Card className="w-full max-w-md fixed bottom-6 right-6 z-50">
      <CardHeader>
        <CardTitle>Chatbot Assistant</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 flex flex-col">
        <ScrollArea className="h-64">
          <div className="space-y-2">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.from === "bot" ? "justify-start" : "justify-end"}`}
              >
                <div
                  className={`px-3 py-2 rounded-md max-w-xs break-words ${
                    msg.from === "bot" ? "bg-gray-200 text-gray-900" : "bg-blue-500 text-white"
                  }`}
                >
                  {msg.text}
                  {msg.options && msg.options.length > 0 && (
                    <div className="mt-2 flex flex-col space-y-1">
                      {msg.options.map((opt) => (
                        <Button
                          key={opt}
                          size="sm"
                          variant="outline"
                          onClick={() => handleOptionClick(opt)}
                        >
                          {opt}
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
        <Button variant="ghost" size="sm" onClick={startChat} className="mt-2 self-center">
          Start Over
        </Button>
      </CardContent>
    </Card>
  );
};

export default ChatBot;
