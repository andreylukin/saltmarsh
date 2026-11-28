import modelkit as mk

# A 2.4 m wide stall. All measurements are metres, Z is up, front is -Y.
wood = mk.material("weathered wood", (0.15, 0.105, 0.07), roughness=0.82, variation=0.18, bump=0.12)
paint = mk.material("faded sea-green paint", (0.12, 0.19, 0.17), roughness=0.8, variation=0.14, bump=0.1)
metal = mk.material("oxidised metal", (0.22, 0.18, 0.12), roughness=0.72, metallic=0.65, variation=0.12, bump=0.08)

def part(name, size, loc, material, bevel=0.008):
    obj = mk.box(name, size, loc)
    mk.finish(obj, bevel=bevel, segments=2)
    obj.data.materials.append(material)
    return obj

part("Back", (2.2, 0.06, 1.9), (0, 0.59, 1.0), paint)
part("Counter", (2.2, 0.65, 0.08), (0, -0.30, 0.91), wood)
part("Front", (2.15, 0.06, 0.78), (0, -0.58, 0.48), paint)
for side in (-1, 1):
    part("Post_L" if side < 0 else "Post_R", (0.09, 0.09, 2.35), (side * 1.09, -0.53, 1.175), wood)
    part("Side_L" if side < 0 else "Side_R", (0.06, 1.16, 0.82), (side * 1.07, 0.0, 0.48), wood)
part("Roof", (2.4, 1.35, 0.1), (0, 0, 2.4), wood)
part("Fascia", (2.33, 0.06, 0.20), (0, -0.66, 2.26), paint)
for i in range(7):
    part("Panel_%02d" % i, (0.015, 0.015, 0.69), (-0.93 + i * 0.31, -0.619, 0.48), metal, 0.002)
