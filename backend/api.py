from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=["http://localhost:4200"],
#     allow_methods=["*"],
#     allow_headers=["*"],
# )
@app.get("/")
async def root(name: str="World"):
    return {"greeting": f"Hello, {name}!"}



   


@app.post("/solve")
def solve():
    pass