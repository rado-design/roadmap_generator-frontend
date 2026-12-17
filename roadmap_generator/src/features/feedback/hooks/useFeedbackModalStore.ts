import { createStore } from "../../../shared/lib/createStore";

interface FeedbackModalState {
  isOpen: boolean;
  open: () => void;
  close: () => void;
}

export const useFeedbackModalStore = createStore<FeedbackModalState>(
  "feedback-modal",
  (set) => ({
    isOpen: false,
    open: () => set({ isOpen: true }),
    close: () => set({ isOpen: false }),
  }),
);
