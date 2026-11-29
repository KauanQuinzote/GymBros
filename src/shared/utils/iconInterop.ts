import { cssInterop } from 'nativewind';
import type { LucideIcon } from 'lucide-react-native';
import {
  Activity,
  ArrowLeft,
  Award,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Delete,
  Dumbbell,
  Edit3,
  Flame,
  History,
  Home,
  Key,
  Link,
  LogOut,
  MessageSquareReply,
  Mic,
  Minus,
  Music,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  Skull,
  Sparkles,
  Timer,
  Trash2,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  Volume2,
  Wifi,
  X,
  Zap,
} from 'lucide-react-native';

const registeredIcons: LucideIcon[] = [
  Activity,
  ArrowLeft,
  Award,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Delete,
  Dumbbell,
  Edit3,
  Flame,
  History,
  Home,
  Key,
  Link,
  LogOut,
  MessageSquareReply,
  Mic,
  Minus,
  Music,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  Skull,
  Sparkles,
  Timer,
  Trash2,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  Volume2,
  Wifi,
  X,
  Zap,
];

export function registerLucideIcons() {
  registeredIcons.forEach((icon) => {
    if (icon) {
      try {
        cssInterop(icon, {
          className: {
            target: 'style',
            nativeStyleToProp: {
              color: true,
              opacity: true,
            },
          },
        });
      } catch {
        // Ignore if already registered or during test mocks
      }
    }
  });
}

// Auto-register upon import
registerLucideIcons();
