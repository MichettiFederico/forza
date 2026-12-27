# Amarok exterior source

Source geometry from main bc147c2, exported in metres with embedded textures. The five static nodes are Body, wheel_fl, wheel_rl, wheel_fr and wheel_rr. The local front is -Z, up is +Y. Keep the node origins when rigging. Wheel centres are 3.097 m apart longitudinally. Align forward to +X and up to +Z for the Unreal vehicle. Verify scale after import.

Inspected in Blender 4.3 via glTF import. The body has 101962 triangles and each wheel 8640. This is a high detail source mesh. Create LODs for play, especially for traffic. The web clearcoat shader and live brake inputs need native materials. Requires a skeleton, physics asset and pawn assignment before use with Chaos. No UE build or Windows package included.
