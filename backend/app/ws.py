from collections import defaultdict
class Manager:
    def __init__(self): self.rooms = defaultdict(set)
    async def connect(self, key, ws):
        await ws.accept(); self.rooms[key].add(ws)
    def disconnect(self, key, ws): self.rooms[key].discard(ws)
    async def broadcast(self, key, msg):
        for ws in list(self.rooms[key]):
            try: await ws.send_json(msg)
            except Exception: self.rooms[key].discard(ws)
manager = Manager()
