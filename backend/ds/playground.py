"""Isolated educational operations over QueueLess' manual data structures."""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import asdict, dataclass
from datetime import datetime, timezone

from backend.ds.bst import BSTNode, TokenBST
from backend.ds.custom_array import TokenArray
from backend.ds.linked_list import ServiceLinkedList
from backend.ds.priority_queue import SchedulingPriorityQueue


MAX_PLAYGROUND_ITEMS = 128


@dataclass(frozen=True)
class PlaygroundItem:
    token_id: str
    value: str


class DuplicateStructureItem(ValueError):
    """Raised when an operation would introduce a duplicate key."""


class DataStructurePlayground:
    """Owns disposable structures separate from live operational queue state."""

    def __init__(self) -> None:
        self.array: TokenArray[PlaygroundItem] = TokenArray(
            capacity=4,
            maximum_capacity=128,
        )
        self.linked_list: ServiceLinkedList[PlaygroundItem] = ServiceLinkedList()
        self.priority_queue: SchedulingPriorityQueue[PlaygroundItem] = (
            SchedulingPriorityQueue()
        )
        self.bst: TokenBST[PlaygroundItem] = TokenBST()
        self._next_array_id = 1
        self._next_linked_id = 1
        self._next_priority_id = 1

    @classmethod
    def from_snapshot(cls, snapshot: object) -> DataStructurePlayground:
        """Restore validated JSON data into the four manual structures."""

        if not isinstance(snapshot, Mapping):
            raise ValueError("playground snapshot must be an object")
        array_data = snapshot.get("array")
        bst_data = snapshot.get("bst")
        if not isinstance(array_data, Mapping) or not isinstance(bst_data, Mapping):
            raise ValueError("playground snapshot is missing a structure")

        array_items = _read_items(
            array_data.get("elements"),
            "A",
            MAX_PLAYGROUND_ITEMS,
        )
        linked_items = _read_items(
            snapshot.get("linked_list"),
            "L",
            MAX_PLAYGROUND_ITEMS,
        )
        priority_items = _read_priority_items(snapshot.get("priority_queue"))
        bst_items = _read_items(
            bst_data.get("preorder"),
            None,
            MAX_PLAYGROUND_ITEMS,
        )
        capacity = array_data.get("capacity")
        if (
            isinstance(capacity, bool)
            or not isinstance(capacity, int)
            or capacity < 4
            or capacity > MAX_PLAYGROUND_ITEMS
            or len(array_items) > capacity
        ):
            raise ValueError("array capacity in playground snapshot is invalid")
        array_size = array_data.get("size")
        bst_size = bst_data.get("size")
        if (
            isinstance(array_size, bool)
            or not isinstance(array_size, int)
            or array_size != len(array_items)
            or isinstance(bst_size, bool)
            or not isinstance(bst_size, int)
            or bst_size != len(bst_items)
        ):
            raise ValueError("playground snapshot structure size is inconsistent")

        playground = cls()
        playground.array = TokenArray[PlaygroundItem](
            capacity=capacity,
            maximum_capacity=MAX_PLAYGROUND_ITEMS,
        )
        for item in array_items:
            playground.array.insert_at(playground.array.size, item)
        for item in linked_items:
            playground.linked_list.insert_tail(item)
        for item, priority, arrival in priority_items:
            playground.priority_queue.enqueue(
                item,
                item.token_id,
                priority,
                arrival,
            )
        for item in bst_items:
            playground.bst.insert(item.token_id, item)

        playground._next_array_id = _next_sequence(array_items, "A")
        playground._next_linked_id = _next_sequence(linked_items, "L")
        playground._next_priority_id = _next_sequence(
            [entry[0] for entry in priority_items],
            "P",
        )
        return playground

    def array_operation(
        self,
        operation: str,
        value: str | None = None,
        index: int | None = None,
    ) -> dict[str, object]:
        if operation == "insert":
            item_value = _required_value(value)
            insert_index = self.array.size if index is None else index
            if self.array.size >= MAX_PLAYGROUND_ITEMS:
                raise ValueError("The array playground limit is 128 items.")
            item = self._new_item("A", self._next_array_id, item_value)
            self.array.insert_at(insert_index, item)
            self._next_array_id += 1
            message = f"Inserted {item.value} at index {insert_index}."
            complexity = "O(n)"
        elif operation == "delete":
            if index is None:
                raise ValueError("An index is required to delete an array item.")
            removed = self.array.delete_at(index)
            message = f"Deleted {removed.value} at index {index}."
            complexity = "O(n)"
        elif operation == "search":
            item_value = _required_value(value)
            found_index = self.array.linear_search(
                lambda item: item.value.casefold() == item_value.casefold()
            )
            message = (
                f"Found {item_value} at index {found_index}."
                if found_index is not None
                else f"{item_value} was not found."
            )
            complexity = "O(n)"
        elif operation == "update":
            if index is None:
                raise ValueError("An index is required to update an array item.")
            item_value = _required_value(value)
            current = self.array.get(index)
            self.array.update_at(
                index,
                PlaygroundItem(token_id=current.token_id, value=item_value),
            )
            message = f"Updated index {index} to {item_value}."
            complexity = "O(1)"
        elif operation == "traverse":
            message = "Array traversed from index 0 to the final occupied slot."
            complexity = "O(n)"
        else:
            raise ValueError("Unsupported array operation.")
        return self._result("Array", operation, message, complexity)

    def linked_list_operation(
        self,
        operation: str,
        value: str | None = None,
        position: int | None = None,
        item_id: str | None = None,
    ) -> dict[str, object]:
        if operation in ("insert_beginning", "insert_end", "insert_position"):
            item_value = _required_value(value)
            if self.linked_list.length >= MAX_PLAYGROUND_ITEMS:
                raise ValueError("The linked-list playground limit is 128 items.")
            item = self._new_item("L", self._next_linked_id, item_value)
            if operation == "insert_beginning":
                self.linked_list.insert_head(item)
                location = "beginning"
            elif operation == "insert_end":
                self.linked_list.insert_tail(item)
                location = "end"
            else:
                if position is None:
                    raise ValueError("A position is required for positional insertion.")
                self.linked_list.insert_at(position, item)
                location = f"position {position}"
            self._next_linked_id += 1
            message = f"Inserted {item.value} ({item.token_id}) at the {location}."
            complexity = "O(1)" if operation != "insert_position" else "O(n)"
        elif operation == "delete":
            key = _required_value(item_id, "Item ID")
            removed = self.linked_list.delete_by_token_id(key)
            message = f"Deleted {removed.value} ({removed.token_id})."
            complexity = "O(n)"
        elif operation == "search":
            item_value = _required_value(value)
            found = self.linked_list.find(
                lambda item: item.value.casefold() == item_value.casefold()
            )
            message = (
                f"Found {found.value} ({found.token_id})."
                if found is not None
                else f"{item_value} was not found."
            )
            complexity = "O(n)"
        elif operation == "traverse":
            message = "Linked list traversed from head to tail."
            complexity = "O(n)"
        else:
            raise ValueError("Unsupported linked-list operation.")
        return self._result("Linked List", operation, message, complexity)

    def priority_queue_operation(
        self,
        operation: str,
        value: str | None = None,
        priority: int | None = None,
        item_id: str | None = None,
    ) -> dict[str, object]:
        if operation == "enqueue":
            item_value = _required_value(value)
            if priority is None:
                raise ValueError("A priority from 0 to 9 is required.")
            if self.priority_queue.size >= MAX_PLAYGROUND_ITEMS:
                raise ValueError("The priority-queue playground limit is 128 items.")
            item = self._new_item("P", self._next_priority_id, item_value)
            self.priority_queue.enqueue(
                item,
                item.token_id,
                priority,
                datetime.now(timezone.utc),
            )
            self._next_priority_id += 1
            message = f"Enqueued {item.value} ({item.token_id}) at priority {priority}."
            complexity = "O(n) including duplicate-key validation; heap insertion is O(log n)."
        elif operation == "dequeue":
            removed = self.priority_queue.dequeue(datetime.now(timezone.utc))
            message = f"Dequeued {removed.item.value} ({removed.token_id})."
            complexity = "O(log n)"
        elif operation == "peek":
            item = self.priority_queue.peek(datetime.now(timezone.utc))
            message = f"Next item is {item.item.value} ({item.token_id})."
            complexity = "O(1)"
        elif operation == "update_priority":
            key = _required_value(item_id, "Item ID")
            if priority is None:
                raise ValueError("A priority from 0 to 9 is required.")
            self.priority_queue.update_priority(key, priority)
            message = f"Updated {key} to priority {priority}."
            complexity = "O(n) lookup plus O(log n) heap repair."
        elif operation == "display":
            message = "Displayed the current heap in level-order storage."
            complexity = "O(n)"
        else:
            raise ValueError("Unsupported priority-queue operation.")
        return self._result("Priority Queue", operation, message, complexity)

    def bst_operation(
        self,
        operation: str,
        key: str | None = None,
        value: str | None = None,
    ) -> dict[str, object]:
        if operation == "insert":
            item_key = _required_value(key, "Key")
            item_value = _required_value(value, "Value")
            if (
                self.bst.size >= MAX_PLAYGROUND_ITEMS
                and self.bst.search(item_key) is None
            ):
                raise ValueError("The BST playground limit is 128 items.")
            item = PlaygroundItem(token_id=item_key, value=item_value)
            try:
                self.bst.insert(item_key, item)
            except ValueError as exc:
                raise DuplicateStructureItem(f"Key {item_key} already exists.") from exc
            message = f"Inserted key {item_key}."
            complexity = "O(log n) average; O(n) worst case."
        elif operation == "search":
            item_key = _required_value(key, "Key")
            found = self.bst.search(item_key)
            message = (
                f"Found {item_key}: {found.value}."
                if found is not None
                else f"Key {item_key} was not found."
            )
            complexity = "O(log n) average; O(n) worst case."
        elif operation == "delete":
            item_key = _required_value(key, "Key")
            try:
                removed = self.bst.delete(item_key)
            except KeyError as exc:
                raise KeyError(f"Key {item_key} was not found.") from exc
            message = f"Deleted key {item_key} ({removed.value})."
            complexity = "O(log n) average; O(n) worst case."
        elif operation in ("inorder", "preorder", "postorder"):
            message = f"Completed {operation} traversal."
            complexity = "O(n)"
        else:
            raise ValueError("Unsupported BST operation.")
        return self._result("BST", operation, message, complexity)

    def snapshot(self) -> dict[str, object]:
        array_elements = [asdict(item) for item in self.array.traverse()]
        now = datetime.now(timezone.utc)
        priority_items = [
            {
                "index": index,
                "token_id": entry.token_id,
                "value": entry.item.value,
                "base_priority": entry.base_priority,
                "effective_priority": self.priority_queue.effective_priority(
                    entry,
                    now,
                ),
                "arrival_timestamp": entry.arrival_timestamp.isoformat(),
            }
            for index, entry in enumerate(self.priority_queue.traverse_heap())
        ]
        return {
            "array": {
                "size": self.array.size,
                "capacity": self.array.capacity,
                "elements": array_elements,
            },
            "linked_list": [asdict(item) for item in self.linked_list.traverse()],
            "priority_queue": priority_items,
            "bst": {
                "size": self.bst.size,
                "root": self._tree_snapshot(self.bst.root),
                "inorder": [asdict(item) for item in self.bst.inorder()],
                "preorder": [asdict(item) for item in self.bst.preorder()],
                "postorder": [asdict(item) for item in self.bst.postorder()],
            },
        }

    def _result(
        self,
        structure: str,
        operation: str,
        message: str,
        complexity: str,
    ) -> dict[str, object]:
        return {
            "structure": structure,
            "operation": operation,
            "message": message,
            "complexity": complexity,
            "snapshot": self.snapshot(),
        }

    @staticmethod
    def _new_item(prefix: str, sequence: int, value: str) -> PlaygroundItem:
        return PlaygroundItem(token_id=f"{prefix}{sequence:03d}", value=value)

    @classmethod
    def _tree_snapshot(
        cls,
        node: BSTNode[PlaygroundItem] | None,
    ) -> dict[str, object] | None:
        if node is None:
            return None
        return {
            "key": node.token_id,
            "value": node.payload.value,
            "left": cls._tree_snapshot(node.left),
            "right": cls._tree_snapshot(node.right),
        }


def _required_value(value: str | None, field_name: str = "Value") -> str:
    if value is None or not value.strip():
        raise ValueError(f"{field_name} is required.")
    return value.strip()


def _read_items(
    raw_items: object,
    required_prefix: str | None,
    maximum_items: int,
) -> list[PlaygroundItem]:
    if not isinstance(raw_items, list) or len(raw_items) > maximum_items:
        raise ValueError("playground item collection is invalid")
    items: list[PlaygroundItem] = []
    seen: set[str] = set()
    for raw_item in raw_items:
        if not isinstance(raw_item, Mapping):
            raise ValueError("playground item must be an object")
        token_id = raw_item.get("token_id")
        value = raw_item.get("value")
        if (
            not isinstance(token_id, str)
            or not token_id
            or len(token_id) > 120
            or not isinstance(value, str)
            or len(value) > 120
            or (required_prefix is not None and not token_id.startswith(required_prefix))
            or token_id in seen
        ):
            raise ValueError("playground item fields are invalid")
        seen.add(token_id)
        items.append(PlaygroundItem(token_id=token_id, value=value))
    return items


def _read_priority_items(
    raw_items: object,
) -> list[tuple[PlaygroundItem, int, datetime]]:
    if not isinstance(raw_items, list) or len(raw_items) > MAX_PLAYGROUND_ITEMS:
        raise ValueError("priority queue snapshot is invalid")
    items: list[tuple[PlaygroundItem, int, datetime]] = []
    seen: set[str] = set()
    for raw_item in raw_items:
        if not isinstance(raw_item, Mapping):
            raise ValueError("priority queue entry must be an object")
        token_id = raw_item.get("token_id")
        value = raw_item.get("value")
        priority = raw_item.get("base_priority")
        arrival_value = raw_item.get("arrival_timestamp")
        if (
            not isinstance(token_id, str)
            or not token_id.startswith("P")
            or token_id in seen
            or not isinstance(value, str)
            or len(value) > 120
            or isinstance(priority, bool)
            or not isinstance(priority, int)
            or not 0 <= priority <= 9
            or not isinstance(arrival_value, str)
        ):
            raise ValueError("priority queue entry fields are invalid")
        try:
            arrival = datetime.fromisoformat(arrival_value)
        except ValueError as exc:
            raise ValueError("priority queue arrival timestamp is invalid") from exc
        if arrival.tzinfo is None:
            raise ValueError("priority queue arrival timestamp must include a timezone")
        seen.add(token_id)
        items.append((PlaygroundItem(token_id=token_id, value=value), priority, arrival))
    return items


def _next_sequence(items: list[PlaygroundItem], prefix: str) -> int:
    maximum = 0
    for item in items:
        suffix = item.token_id[len(prefix):]
        if suffix.isdigit():
            maximum = max(maximum, int(suffix))
    return maximum + 1
