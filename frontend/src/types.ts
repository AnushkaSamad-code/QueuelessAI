export type PriorityLevel = "URGENT" | "APPOINTMENT" | "STANDARD";
export type UserRole = "CUSTOMER" | "STAFF" | "ADMIN";
export type Theme = "dark" | "light";
export type AppointmentStatus = "BOOKED" | "VERIFIED" | "CANCELLED" | "WALK_IN" | "NOT_SCHEDULED";
export type StaffView =
  | "Dashboard"
  | "Customer Booking"
  | "Counter Console"
  | "Queue Management"
  | "Services & Counters"
  | "AI Search & Graph Visualizer"
  | "DS Visualizer"
  | "Reports & Analytics"
  | "Profile";

export interface AuthUser {
  id: number;
  full_name: string;
  email: string;
  role: UserRole;
}

export interface AuthResponse {
  access_token: string;
  token_type: "bearer";
  user: AuthUser;
}

export interface Token {
  token_id: string;
  customer_name: string;
  service_id: string;
  priority_level: PriorityLevel;
  status: string;
  counter_id: string | null;
  assigned_path: string[];
  eta_min: number | null;
  arrival_timestamp: string;
  updated_at: string;
  service_started_at?: string | null;
  completed_at?: string | null;
  appointment_code?: string | null;
  scheduled_at?: string | null;
  appointment_status?: AppointmentStatus;
}

export interface Counter {
  counter_id: string;
  name: string;
  status: "OPEN" | "CLOSED" | string;
  queue_length: number;
  current_token_id: string | null;
  supported_services: string[];
}

export interface StateSnapshot {
  counters: Counter[];
  active_tokens: Token[];
  queues: Record<string, Token[]>;
  stats: {
    active_token_count: number;
    waiting_count: number;
    in_progress_count: number;
    completed_count: number;
    average_eta_min: number | null;
    priority_queue_size: number;
  };
}

export interface BookResponse {
  token: Token;
  appointment: Appointment;
  recommendation: {
    counter_id: string;
    optimal_path: string[];
    total_cost: number;
    estimated_wait_min: number;
    route_cost: number;
    strategy: "minimum_projected_finish_time";
  };
}

export interface Appointment {
  appointment_code: string;
  token_id: string;
  scheduled_at: string | null;
  status: AppointmentStatus;
  verified_at: string | null;
}

export interface TokenAppointment {
  appointment_code?: string;
  token_id: string;
  scheduled_at: string | null;
  status: AppointmentStatus;
  verified_at: string | null;
}

export interface CustomerAppointment extends Appointment {
  customer_name: string;
  service_id: string;
  token_status: string;
  priority_level: PriorityLevel;
  eta_min: number | null;
}

export interface TokenResponse {
  token: Token;
  optimal_path: string[];
  eta_min: number | null;
  appointment: TokenAppointment | null;
}

export interface SearchResult {
  algorithm: "BFS" | "UCS" | "A*";
  optimal_path: string[];
  total_cost: number | null;
  nodes_expanded: number;
  trace_steps: SearchTraceStep[];
  heuristic_values?: Record<string, number>;
}

export interface SearchComparison {
  service_id: string;
  graph: {
    nodes: SearchGraphNode[];
    edges: SearchGraphEdge[];
    width: number;
    height: number;
  };
  results: Record<"BFS" | "UCS" | "A*", SearchResult>;
  problem_formulation: {
    initial_state: string;
    goal_state: string;
    actions: string[];
    transition_model: string;
    state_space: string;
    path_cost_function: string;
    heuristic_function: string;
    goal_test: string;
  };
}

export interface SearchTraceStep {
  step: number;
  current_node: string;
  frontier: string[];
  visited: string[];
  action: string;
  g_cost: number;
  h_cost: number;
  f_cost: number;
  frontier_costs: SearchCostEntry[];
  node_costs: Record<string, SearchCostEntry>;
  traversed_edges: Array<{ source: string; target: string }>;
}

export interface SearchCostEntry {
  node?: string;
  g_cost: number;
  h_cost: number;
  f_cost: number;
}

export interface SearchGraphNode {
  id: string;
  label: string;
  x: number;
  y: number;
  lifecycle_state: string;
  counter_id: string | null;
  stage: string | null;
}

export interface SearchGraphEdge {
  source: string;
  target: string;
  action: string;
  cost: number;
  source_x: number;
  source_y: number;
  target_x: number;
  target_y: number;
}

export interface ArraySnapshot {
  capacity: number;
  size: number;
  elements: Token[];
  slots: Array<Token | null>;
}

export interface HeapEntry {
  index: number;
  token_id: string;
  base_priority: number;
  effective_priority: number;
  arrival_timestamp: string;
}

export interface InspectorSnapshot {
  token_array: ArraySnapshot;
  counter_linked_lists: Record<string, Token[]>;
  priority_queue: HeapEntry[];
  bst: {
    inorder: Token[];
    preorder: Token[];
    postorder: Token[];
  };
}

export interface Service {
  id: string;
  service_id: string;
  name: string;
  category: string;
  duration: string;
  description: string;
  required_stages: string[];
  estimated_durations_min: Record<string, number>;
}

export interface ReportSummary {
  total_appointments: number;
  waiting_count: number;
  in_progress_count: number;
  completed_count: number;
  average_wait_min: number | null;
  waiting_time_sample_count: number;
  waiting_time_excluded: {
    status: number;
    missing_timestamp: number;
    invalid_timestamp: number;
    negative_duration: number;
  };
  open_counters: number;
  busy_counters: number;
  utilization_pct: number;
  counters: Array<{
    counter_id: string;
    name: string;
    status: string;
    waiting_count: number;
    in_progress_count: number;
    completed_count: number;
    utilization_pct: number;
  }>;
}

export interface PlaygroundItem {
  token_id: string;
  value: string;
}

export interface DSPlaygroundSnapshot {
  array: {
    size: number;
    capacity: number;
    elements: PlaygroundItem[];
  };
  linked_list: PlaygroundItem[];
  priority_queue: Array<{
    index: number;
    token_id: string;
    value: string;
    base_priority: number;
    effective_priority: number;
    arrival_timestamp: string;
  }>;
  bst: {
    size: number;
    root: BSTPlaygroundNode | null;
    inorder: PlaygroundItem[];
    preorder: PlaygroundItem[];
    postorder: PlaygroundItem[];
  };
}

export interface BSTPlaygroundNode {
  key: string;
  value: string;
  left: BSTPlaygroundNode | null;
  right: BSTPlaygroundNode | null;
}

export interface DSOperationResult {
  structure: string;
  operation: string;
  message: string;
  complexity: string;
  snapshot: DSPlaygroundSnapshot;
}
