class TreeNode:

    def __init__(self, column=None, pruned=False):
        self.type = "leaf"      # "max" | "min" | "leaf"
        self.column = column    # move (0-based column) that led to this node, None for the root
        self.value = None       # minimax value (heuristic value for leaves), None if pruned
        self.alpha = None
        self.beta = None
        self.pruned = pruned    # True if alpha-beta cut this branch before evaluating it
        self.children = []  #children is a list of TreeNodes

    def finish(self, node_type, value, alpha=None, beta=None):
        self.type = node_type
        self.value = value
        self.alpha = alpha
        self.beta = beta

    def add_child(self, column):
        child = TreeNode(column)
        self.children.append(child)
        return child

    def add_pruned(self, columns):
        for column in columns:
            self.children.append(TreeNode(column, pruned=True))

    def count(self):
        """Number of nodes the search actually expanded (pruned stubs are not counted)."""
        return 0 if self.pruned else 1 + sum(c.count() for c in self.children)

    def to_dict(self, node_id="0"):
        # JSON cannot hold +-infinity, so alpha/beta become null when infinite.
        def finite(x):
            return x if x is not None and abs(x) != float("inf") else None

        return {
            "id": node_id,
            "type": self.type,
            "column": self.column,
            "value": finite(self.value),
            "alpha": finite(self.alpha),
            "beta": finite(self.beta),
            "pruned": self.pruned,
            "children": [c.to_dict(f"{node_id}-{i}") for i, c in enumerate(self.children)],
        }
