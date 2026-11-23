from backend.models import Node
from backend.alpha_beta_algorithm import alpha_beta_search

def print_board(board):
    print("\n0 1 2 3 4 5 6")
    print("-" * 13)
    for row in board:
        print(" ".join(str(cell) for cell in row))
    print()

def main():
    board = [[0 for _ in range(7)] for _ in range(6)]
    current_node = Node(board, player=1) # 1 = AI, 2 = Human
    k = 3 

    while not current_node.is_terminal():
        print_board(current_node.board)

        if current_node.player == 1:
            print("AI is thinking...")
            move = alpha_beta_search(current_node, k, float('-inf'), float('inf'))
            print(f"AI chose column: {move}")
        else:
            valid_moves = current_node.get_children()
            move = int(input(f"Your turn! Choose column {valid_moves}: "))
            while move not in valid_moves:
                move = int(input(f"Invalid! Choose from {valid_moves}: "))

        current_node = current_node.make_move(move)

    print_board(current_node.board)

if __name__ == "__main__":
    main()