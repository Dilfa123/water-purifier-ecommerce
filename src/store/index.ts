// State management store foundation (populated in Phase 2+ for auth, cart, and order state).
export interface RootStoreState {
  initialized: boolean;
}

export const initialRootStoreState: RootStoreState = {
  initialized: true,
};

