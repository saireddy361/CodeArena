import { useEffect, useState } from "react";
import api from "../api/axios";
import Layout from "../components/Layout";
import DataTable from "../components/DataTable";
import SearchBar from "../components/SearchBar";
import FilterBar from "../components/FilterBar";
import ProblemModal from "../components/ProblemModal";
import ConfirmModal from "../components/ConfirmModal";
import { notify } from "../utils/notify";

export default function ManageProblems() {
    const [problems, setProblems] = useState([]);
    const [search, setSearch] = useState("");
    const [difficultyFilter, setDifficultyFilter] = useState("ALL");
    const [sortBy, setSortBy] = useState("TITLE");
    const [showModal, setShowModal] = useState(false);
    const [selectedProblem, setSelectedProblem] = useState(null);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteId, setDeleteId] = useState(null);

    useEffect(() => {
        loadProblems();
    }, []);

    const loadProblems = async () => {
        try{
            const res = await api.get("/admin/problems");
            setProblems(res.data.data);
        }
        catch(err){
            console.log(err);
        }
    };

    const saveProblem = async (problem) => {
        try {
            if (selectedProblem) {
                await api.put(
                    `/admin/problems/${selectedProblem.id}`,
                    problem
                );
                notify.success("Problem Updated Successfully");
            } else {
                await api.post(
                    "/admin/problems",
                    problem
                );
                notify.success("Problem Added Successfully");
            }
            setShowModal(false);
            loadProblems();
        } catch (err) {
            console.log(err);
        }
    };

    const editProblem = async (problem) => {
        try {
            const res = await api.get(`/admin/problems/${problem.id}/testcases`);
            setSelectedProblem({
                ...problem,
                sampleTests: res.data.data.sampleTests || [],
                hiddenTests: res.data.data.hiddenTests || [],
            });
            setShowModal(true);
        } catch (err) {
            console.log(err);
        }
    };

    const filteredProblems = [...problems]
        .filter((problem) => {
            const q = search.trim().toLowerCase();
            const idStr = problem.id != null ? String(problem.id) : "";
            const matchesSearch =
                !q ||
                idStr === q ||
                idStr.includes(q) ||
                (problem.title &&
                    problem.title.toLowerCase().includes(q)) ||
                (problem.topics &&
                    problem.topics.toLowerCase().includes(q));
            const matchesDifficulty =
                difficultyFilter === "ALL" ||
                problem.difficulty === difficultyFilter;
            return matchesSearch && matchesDifficulty;
        })
        .sort((a, b) => {
            switch (sortBy) {
                case "TITLE":
                    return a.title.localeCompare(b.title);
                case "TITLE_DESC":
                    return b.title.localeCompare(a.title);
                case "EASY_HARD": {
                    const order = { EASY: 1, MEDIUM: 2, HARD: 3 };
                    return order[a.difficulty] - order[b.difficulty];
                }
                case "HARD_EASY": {
                    const order = { EASY: 1, MEDIUM: 2, HARD: 3 };
                    return order[b.difficulty] - order[a.difficulty];
                }
                default:
                    return 0;
            }
        });

    const confirmDelete = async () => {
        try {
            await api.delete(`/admin/problems/${deleteId}`);
            setShowDeleteModal(false);
            loadProblems();
        } catch (err) {
            console.log(err);
        }
    };

    return(
        <Layout>
            <div className="d-flex justify-content-between mb-4">
                <SearchBar
                    value={search}
                    onChange={setSearch}
                    placeholder="Search by ID, title, or topic..."
                />
                <div className="d-flex gap-3">
                    <FilterBar
                        value={difficultyFilter}
                        onChange={setDifficultyFilter}
                        options={[
                            { value: "ALL", label: "All Difficulty" },
                            { value: "EASY", label: "Easy" },
                            { value: "MEDIUM", label: "Medium" },
                            { value: "HARD", label: "Hard" },
                        ]}
                    />
                    <FilterBar
                        value={sortBy}
                        onChange={setSortBy}
                        options={[
                            { value: "TITLE", label: "Title A-Z" },
                            { value: "TITLE_DESC", label: "Title Z-A" },
                            { value: "EASY_HARD", label: "Easy → Hard" },
                            { value: "HARD_EASY", label: "Hard → Easy" },
                        ]}
                    />
                    <button
                        className="btn btn-success"
                        onClick={() => {
                            setSelectedProblem(null);
                            setShowModal(true);
                        }}
                    >
                        + Add Problem
                    </button>
                </div>
            </div>
            <DataTable
                columns={["ID", "Title", "Difficulty", "Actions"]}
            >
                {filteredProblems.map((problem) => (
                    <tr key={problem.id}>
                        <td>{problem.id}</td>
                        <td>{problem.title}</td>
                        <td>
                            <span
                                className={`badge ${
                                    problem.difficulty === "EASY"
                                        ? "bg-success"
                                        : problem.difficulty === "MEDIUM"
                                        ? "bg-warning text-dark"
                                        : "bg-danger"
                                }`}
                            >
                                {problem.difficulty}
                            </span>
                        </td>
                        <td>
                            <button
                                className="btn btn-primary btn-sm me-2"
                                onClick={() => editProblem(problem)}
                            >
                                Edit
                            </button>
                            <button
                                className="btn btn-danger btn-sm"
                                onClick={() => {
                                    setDeleteId(problem.id);
                                    setShowDeleteModal(true);
                                }}
                            >
                                Delete
                            </button>
                        </td>
                    </tr>
                ))}
            </DataTable>
            <ProblemModal
                show={showModal}
                onClose={() => setShowModal(false)}
                onSave={saveProblem}
                initialData={selectedProblem}
            />
            <ConfirmModal
                show={showDeleteModal}
                title="Delete Problem"
                message="Are you sure you want to delete this problem?"
                onConfirm={confirmDelete}
                onCancel={() => setShowDeleteModal(false)}
            />
        </Layout>
    );
}
