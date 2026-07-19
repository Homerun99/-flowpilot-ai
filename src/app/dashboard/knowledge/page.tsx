"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Plus, BookOpen, Search, MoreHorizontal, Trash2, Download, FileText, File, FileSpreadsheet, Folder, Upload, Clock, HardDrive } from "lucide-react";

interface KnowledgeDoc {
  id: string;
  title: string;
  type: "pdf" | "doc" | "txt" | "spreadsheet";
  size: string;
  folder: string;
  uploadedAt: string;
  pages?: number;
}

const folders = [
  { id: "all", name: "All Documents", icon: BookOpen },
  { id: "company", name: "Company Info", icon: Folder },
  { id: "products", name: "Products & Services", icon: Folder },
  { id: "processes", name: "Processes", icon: Folder },
  { id: "faq", name: "FAQs", icon: Folder },
];

const initialDocs: KnowledgeDoc[] = [
  { id: "1", title: "Company Overview 2026.pdf", type: "pdf", size: "2.4 MB", folder: "company", uploadedAt: "2026-06-10", pages: 12 },
  { id: "2", title: "Product Catalog.docx", type: "doc", size: "1.8 MB", folder: "products", uploadedAt: "2026-06-12", pages: 24 },
  { id: "3", title: "Onboarding Checklist.txt", type: "txt", size: "12 KB", folder: "processes", uploadedAt: "2026-06-15" },
  { id: "4", title: "FAQ - Common Questions.docx", type: "doc", size: "856 KB", folder: "faq", uploadedAt: "2026-06-18", pages: 8 },
  { id: "5", title: "Pricing Sheet 2026.xlsx", type: "spreadsheet", size: "1.2 MB", folder: "products", uploadedAt: "2026-06-20" },
  { id: "6", title: "Standard Operating Procedures.pdf", type: "pdf", size: "3.1 MB", folder: "processes", uploadedAt: "2026-06-22", pages: 45 },
];

const fileIcons: Record<string, React.ReactNode> = {
  pdf: <FileText className="h-5 w-5 text-red-500" />,
  doc: <FileText className="h-5 w-5 text-blue-500" />,
  txt: <File className="h-5 w-5 text-gray-500" />,
  spreadsheet: <FileSpreadsheet className="h-5 w-5 text-green-500" />,
};

export default function KnowledgeBasePage() {
  const [docs, setDocs] = useState<KnowledgeDoc[]>(initialDocs);
  const [search, setSearch] = useState("");
  const [activeFolder, setActiveFolder] = useState("all");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const filtered = docs.filter((doc) => {
    const matchesSearch = doc.title.toLowerCase().includes(search.toLowerCase());
    const matchesFolder = activeFolder === "all" || doc.folder === activeFolder;
    return matchesSearch && matchesFolder;
  });

  const handleDelete = (id: string) => setDocs(docs.filter(d => d.id !== id));
  const getFolderName = (folderId: string) => folders.find(f => f.id === folderId)?.name || folderId;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Knowledge Base</h1>
          <p className="text-muted-foreground">Upload documents, FAQs, and data to teach your AI employees.</p>
        </div>
        <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
          <DialogTrigger className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-xs hover:bg-primary/80 transition-colors">
            <Upload className="mr-2 h-4 w-4" /> Upload Document
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Upload Document</DialogTitle>
              <DialogDescription>Upload PDF, Word, or text files to your knowledge base.</DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <div
                className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-12 transition-colors ${dragOver ? "border-primary bg-primary/5" : "border-muted-foreground/25"}`}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => { e.preventDefault(); setDragOver(false); setUploadOpen(false); }}
              >
                <Upload className="h-10 w-10 text-muted-foreground/40" />
                <p className="mt-4 text-sm font-medium text-foreground">Drop files here or click to browse</p>
                <p className="mt-1 text-xs text-muted-foreground">Supports PDF, DOCX, TXT (max 25MB each)</p>
                <Button variant="outline" className="mt-4" onClick={() => setUploadOpen(false)}>
                  <Upload className="mr-2 h-4 w-4" /> Browse Files
                </Button>
              </div>
            </div>
            <DialogFooter className="text-xs text-muted-foreground">Files are processed and indexed for AI search within minutes.</DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search documents..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
      </div>

      <div className="flex flex-col gap-6 lg:flex-row">
        <aside className="lg:w-56 shrink-0">
          <nav className="space-y-1">
            {folders.map((folder) => {
              const Icon = folder.icon;
              const count = folder.id === "all" ? docs.length : docs.filter(d => d.folder === folder.id).length;
              return (
                <button key={folder.id} onClick={() => setActiveFolder(folder.id)}
                  className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    activeFolder === folder.id ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4" /><span className="flex-1 text-left">{folder.name}</span>
                  <Badge variant="secondary" className="text-xs">{count}</Badge>
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="flex-1">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed p-16 text-center">
              <BookOpen className="h-12 w-12 text-muted-foreground/40" />
              <h3 className="mt-4 text-lg font-semibold">No documents {search ? "matching your search" : "yet"}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{search ? "Try a different search term." : "Upload your first document to teach your AI employees."}</p>
              {!search && <Button onClick={() => setUploadOpen(true)} className="mt-4"><Upload className="mr-2 h-4 w-4" />Upload Document</Button>}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {filtered.map((doc) => (
                <Card key={doc.id} className="group">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 shrink-0">{fileIcons[doc.type] || <File className="h-5 w-5" />}</div>
                        <div className="min-w-0">
                          <CardTitle className="text-sm font-medium leading-tight truncate max-w-[200px]">{doc.title}</CardTitle>
                          <CardDescription className="text-xs">{getFolderName(doc.folder)}</CardDescription>
                        </div>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger>
                          <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"><MoreHorizontal className="h-4 w-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem><Download className="mr-2 h-4 w-4" />Download</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-destructive" onClick={() => handleDelete(doc.id)}><Trash2 className="mr-2 h-4 w-4" />Delete</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardHeader>
                  <CardFooter className="border-t pt-3">
                    <div className="flex w-full items-center gap-3 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1"><HardDrive className="h-3 w-3" />{doc.size}</div>
                      {doc.pages && <><span>·</span><span>{doc.pages} pages</span></>}
                      <span className="ml-auto flex items-center gap-1"><Clock className="h-3 w-3" />{doc.uploadedAt}</span>
                    </div>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}