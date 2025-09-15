from graphviz import Digraph

# Create use case diagram
dot = Digraph()


# Define actors
dot.node("F", "Freelancer", shape="box")
dot.node("A", "Team Leader/Admin", shape="box")
dot.node("S", "System (HRMS)", shape="component")

# Define use cases (ellipses)
dot.node("UC1", "Report Task", shape="ellipse")
dot.node("UC2", "Submit Evidence", shape="ellipse")
dot.node("UC3", "Receive Notification", shape="ellipse")
dot.node("UC4", "Review Task", shape="ellipse")
dot.node("UC5", "Approve/Reject Task", shape="ellipse")
dot.node("UC6", "Assign Score", shape="ellipse")
dot.node("UC7", "Update Benefit Eligibility", shape="ellipse")

# Relationships for Freelancer
dot.edge("F", "UC1")
dot.edge("F", "UC2")
dot.edge("F", "UC3")

# Relationships for Admin
dot.edge("A", "UC4")
dot.edge("A", "UC5")
dot.edge("A", "UC6")

# Relationships for System
dot.edge("S", "UC7")

# Connect workflow
dot.edge("UC1", "UC4")
dot.edge("UC2", "UC4")
dot.edge("UC4", "UC5")
dot.edge("UC5", "UC6")
dot.edge("UC6", "UC7")
dot.edge("UC5", "UC3")

# Render diagram
dot.render("usecase_graph", format="png", cleanup=True)

