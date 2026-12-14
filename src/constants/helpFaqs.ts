export interface HelpFaqItem {
  id: string;
  question: string;
  answer: string;
}

export const DEFAULT_HELP_FAQS: HelpFaqItem[] = [
  {
    id: 'what-is-aisa',
    question: 'What is AISA™ (aisa24.com)?',
    answer:
      'AISA™ is an intelligent AI Super App and AI Mall platform developed by UWO. It combines multilingual conversational AI (19+ languages), voice and document intelligence, personal tasks & reminders, and a marketplace of specialized AI agents like AI Legal, UWO Connect, and AI Education.',
  },
  {
    id: 'sync-mobile-web',
    question: 'Does my AISA™ account sync between the Mobile App and Website?',
    answer:
      'Yes! Both the AISA™ website (aisa24.com) and the AISA™ Android/iOS mobile apps connect to the exact same backend and database. Signing in with the same account syncs your chat history, locked chats, subscribed AI agents, reminders, tasks, and personalizations.',
  },
  {
    id: 'ai-mall-agents',
    question: 'How do AI Mall Marketplace agents work?',
    answer:
      'In the AI Mall Marketplace, you can browse specialized AI agents across Business OS, Data & Intelligence, Sales & Marketing, HR & Finance, Design & Creative, and Medical & Health AI. Click any agent to view details, add it to your workspace, launch its web app, or download its mobile app.',
  },
  {
    id: 'privacy-security',
    question: 'How does AISA™ protect my conversations and privacy?',
    answer:
      'AISA™ supports a 4-digit Chat Lock PIN for private chats, active device session management where you can revoke unknown devices, and an option in Profile & Settings to disable saving conversation history.',
  },
  {
    id: 'upgrade-plans',
    question: 'How can I upgrade to AISA™ Pro or Team?',
    answer:
      'Visit the Plans page to compare Free, Pro, and Team tiers, or open the Support Desk tab on this page to request an upgrade or enterprise onboarding.',
  },
];
