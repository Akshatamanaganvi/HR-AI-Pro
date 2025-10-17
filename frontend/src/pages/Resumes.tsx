// frontend/src/screens/Resumes.tsx
import React, { useEffect, useState } from "react";
import axios from "axios";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { FileText, Upload, Search, Download, Eye, Trash2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface Resume {
  id: string;
  candidateName: string;
  email: string;
  phone: string;
  skills: string[];
  experience: number;
  education: string;
  matchScore: number; // 0-100
  uploadDate: string;
}

const Resumes: React.FC = () => {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [jdFile, setJDFile] = useState<File | null>(null);
  const [resumeFileName, setResumeFileName] = useState<string>("");
  const [jdFileName, setJDFileName] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterExp, setFilterExp] = useState("all");
  const [filterMatch, setFilterMatch] = useState("all");
  const [sortBy, setSortBy] = useState<"score_desc" | "score_asc" | "date_desc">("score_desc");
  const [loading, setLoading] = useState(false);

  // Analytics
  const [topSkills, setTopSkills] = useState<{ [skill: string]: number }>({});

  const fetchResumes = async () => {
    setLoading(true);
    try {
      let url = "http://127.0.0.1:5000/api/resumes?page=1&per_page=100";
      // backend filters supported by your route; we still fetch full page then filter client-side for responsiveness
      const res = await axios.get(url);
      const dataRaw: any[] = res.data.resumes || [];
      const data: Resume[] = dataRaw.map((r) => ({
        id: String(r.resume_id ?? r.id ?? ""),
        candidateName: (r.extracted_fields?.candidate_name as string) || r.candidate_name || "N/A",
        email: r.extracted_fields?.email || r.email || "",
        phone: r.extracted_fields?.phone || r.phone || "",
        skills: r.skills || [],
        experience: (r.experience as number) || 0,
        education: r.education || "",
        matchScore: Math.round((r.match_score ?? r.matchScore ?? 0) * 100), // convert 0.x to percent
        uploadDate: r.uploaded_at || r.uploadDate || "",
      }));
      setResumes(data);

      // Top skills
      const skillCount: { [skill: string]: number } = {};
      data.forEach((r) => (r.skills || []).forEach((s) => (skillCount[s] = (skillCount[s] || 0) + 1)));
      setTopSkills(skillCount);
    } catch (err) {
      console.error(err);
      toast({ title: "Failed to fetch resumes" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResumes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUploadResume = async () => {
    if (!resumeFile) return toast({ title: "Select a resume file first" });
    const formData = new FormData();
    formData.append("file", resumeFile);
    formData.append("uploaded_by", "12"); // replace with actual user id
    formData.append("candidate_id", "101"); // adjust if needed
    try {
      await axios.post("http://127.0.0.1:5000/api/resumes/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast({ title: "Resume uploaded" });
      setResumeFile(null);
      setResumeFileName("");
      fetchResumes();
    } catch (err) {
      console.error(err);
      toast({ title: "Failed to upload resume" });
    }
  };

  const handleUploadJD = async () => {
    if (!jdFile) return toast({ title: "Select a JD file first" });
    const formData = new FormData();
    formData.append("file", jdFile);
    formData.append("uploaded_by", "12"); // replace with actual user id
    try {
      await axios.post("http://127.0.0.1:5000/api/resumes/upload_jd", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast({ title: "JD uploaded" });
      setJDFile(null);
      setJDFileName("");
      fetchResumes();
    } catch (err) {
      console.error(err);
      toast({ title: "Failed to upload JD" });
    }
  };

  const handleDownload = (id: string) => {
    window.open(`http://127.0.0.1:5000/api/resumes/${id}/download`, "_blank");
  };

  const handleRemove = async (id: string) => {
    if (!confirm("Remove this resume?")) return;
    try {
      await axios.delete(`http://127.0.0.1:5000/api/resumes/${id}`);
      toast({ title: "Resume removed" });
      setResumes((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      console.error(err);
      toast({ title: "Failed to remove resume" });
    }
  };

  const getMatchColor = (score: number) => {
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-yellow-500";
    return "text-red-600";
  };

  // client-side filtering & sorting
  const filteredResumes = resumes
    .filter((r) => {
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        r.candidateName.toLowerCase().includes(q) ||
        r.skills.some((s) => s.toLowerCase().includes(q)) ||
        r.email.toLowerCase().includes(q);
      const matchesExp =
        filterExp === "all" ||
        (filterExp === "0-2" && r.experience <= 2) ||
        (filterExp === "3-5" && r.experience >= 3 && r.experience <= 5) ||
        (filterExp === "6+" && r.experience >= 6);
      const matchesScore =
        filterMatch === "all" ||
        (filterMatch === "high" && r.matchScore >= 80) ||
        (filterMatch === "medium" && r.matchScore >= 60 && r.matchScore < 80) ||
        (filterMatch === "low" && r.matchScore < 60);
      return matchesSearch && matchesExp && matchesScore;
    })
    .sort((a, b) => {
      if (sortBy === "score_desc") return b.matchScore - a.matchScore;
      if (sortBy === "score_asc") return a.matchScore - b.matchScore;
      // date_desc fallback (newest first)
      const ta = new Date(a.uploadDate).getTime() || 0;
      const tb = new Date(b.uploadDate).getTime() || 0;
      return tb - ta;
    });

  const avgMatch = filteredResumes.length
    ? Math.round(filteredResumes.reduce((s, r) => s + r.matchScore, 0) / filteredResumes.length)
    : 0;

  return (
    <div className="p-6 bg-gray-50 min-h-screen space-y-6">
      {/* header */}
      <div className="flex items-start justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Resume Management</h1>
          <p className="text-sm text-gray-500">AI-powered resume analysis and candidate matching</p>
        </div>

        {/* upload controls */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch">
          <label className="flex items-center gap-2 bg-white px-3 py-2 rounded border">
            <input
              type="file"
              accept=".pdf,.docx"
              onChange={(e) => {
                const f = e.target.files?.[0] || null;
                setResumeFile(f);
                setResumeFileName(f ? f.name : "");
              }}
              className="hidden"
            />
            <span className="text-sm text-gray-600">{resumeFileName || "No file chosen"}</span>
            <Button onClick={() => document.querySelector<HTMLInputElement>('input[type="file"]')?.click()} className="ml-2" variant="ghost">
              <Upload className="h-4 w-4" />
            </Button>
            <Button onClick={handleUploadResume} disabled={!resumeFile}>
              Upload Resume
            </Button>
          </label>

          <label className="flex items-center gap-2 bg-white px-3 py-2 rounded border">
            <input
              type="file"
              accept=".txt"
              onChange={(e) => {
                const f = e.target.files?.[0] || null;
                setJDFile(f);
                setJDFileName(f ? f.name : "");
              }}
              className="hidden"
            />
            <span className="text-sm text-gray-600">{jdFileName || "No JD chosen"}</span>
            <Button onClick={() => document.querySelectorAll<HTMLInputElement>('input[type="file"]')[1]?.click()} className="ml-2" variant="ghost">
              <Upload className="h-4 w-4" />
            </Button>
            <Button onClick={handleUploadJD} disabled={!jdFile} variant="secondary">
              Upload JD
            </Button>
          </label>
        </div>
      </div>

      {/* analytics: single horizontal row */}
      <div className="flex gap-4 items-stretch w-full">
        <Card className="flex-1">
          <CardHeader className="flex items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Total Resumes</CardTitle>
            <FileText className="h-4 w-4 text-gray-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-800">{resumes.length}</div>
            <div className="text-xs text-gray-500">Parsed & analyzed</div>
          </CardContent>
        </Card>

        <Card className="w-48">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Avg Match Score</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-800">{avgMatch}%</div>
            <div className="text-xs text-gray-500">Across filtered results</div>
          </CardContent>
        </Card>

        <Card className="flex-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Top Skills</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {Object.entries(topSkills)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 8)
                .map(([skill, count]) => (
                  <Badge key={skill} variant="secondary" className="text-xs">
                    {skill} ({count})
                  </Badge>
                ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* filters & sort */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search by name, email or skills..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>

        <Select value={filterExp} onValueChange={setFilterExp}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Experience" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All experience</SelectItem>
            <SelectItem value="0-2">0-2 years</SelectItem>
            <SelectItem value="3-5">3-5 years</SelectItem>
            <SelectItem value="6+">6+ years</SelectItem>
          </SelectContent>
        </Select>

        <Select value={filterMatch} onValueChange={setFilterMatch}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Match score" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All scores</SelectItem>
            <SelectItem value="high">High (80%+)</SelectItem>
            <SelectItem value="medium">Medium (60-79%)</SelectItem>
            <SelectItem value="low">Low (&lt;60%)</SelectItem>
          </SelectContent>
        </Select>

        <Select value={sortBy} onValueChange={(v) => setSortBy(v as any)}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Sort" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="score_desc">Score: High → Low</SelectItem>
            <SelectItem value="score_asc">Score: Low → High</SelectItem>
            <SelectItem value="date_desc">Newest first</SelectItem>
          </SelectContent>
        </Select>

        <div className="ml-auto">
          <Button onClick={fetchResumes} variant="outline">Refresh</Button>
        </div>
      </div>

      {/* table */}
      <Card>
        <CardContent className="overflow-x-auto">
          {loading ? (
            <div className="py-8 text-center">Loading...</div>
          ) : (
            <Table className="min-w-full">
              <TableHeader>
                <TableRow>
                  <TableHead>Candidate</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Skills</TableHead>
                  <TableHead>Experience</TableHead>
                  <TableHead>Education</TableHead>
                  <TableHead>Match Score</TableHead>
                  <TableHead>Upload Date</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {filteredResumes.map((r) => (
                  <TableRow key={r.id} className="hover:bg-gray-50">
                    <TableCell className="font-medium">{r.candidateName}</TableCell>

                    <TableCell>
                      <div className="text-sm">
                        <div>{r.email || "—"}</div>
                        <div className="text-gray-500 text-xs">{r.phone || "—"}</div>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {r.skills.slice(0, 5).map((s) => (
                          <Badge key={s} variant="secondary" className="text-xs">{s}</Badge>
                        ))}
                      </div>
                    </TableCell>

                    <TableCell>{r.experience} yrs</TableCell>
                    <TableCell>{r.education || "—"}</TableCell>

                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className={`h-2 rounded flex-1 bg-gray-200 overflow-hidden`}>
                          <div className={`h-2 ${r.matchScore >= 80 ? "bg-green-500" : r.matchScore >= 60 ? "bg-yellow-400" : "bg-red-500"}`} style={{ width: `${r.matchScore}%` }} />
                        </div>
                        <div className={`text-sm font-semibold ${getMatchColor(r.matchScore)}`}>{r.matchScore}%</div>
                      </div>
                    </TableCell>

                    <TableCell>{r.uploadDate ? new Date(r.uploadDate).toLocaleString() : "—"}</TableCell>

                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => toast({ title: "Preview not implemented" })}>
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDownload(r.id)}>
                          <Download className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleRemove(r.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredResumes.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-6 text-sm text-gray-500">
                      No resumes found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Resumes;
