class Node:
    def __init__(self, board, player):
        self.board = board
        self.player = player

    def is_terminal(self):
        return 0 not in self.board[0] # first row has no empty spaces

    def get_children(self):
        valid_moves = []
        for col in range(len(self.board[0])):
            if self.board[0][col] == 0:
                valid_moves.append(col)
        return valid_moves

    def make_move(self, col):
        new_board = [row[:] for row in self.board]

        for row in range(len(new_board) - 1, -1, -1):
            if new_board[row][col] == 0:
                new_board[row][col] = self.player
                break

        next_player = 2 if self.player == 1 else 1

        return Node(new_board, next_player)