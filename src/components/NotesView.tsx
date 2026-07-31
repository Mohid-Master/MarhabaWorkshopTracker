import React, { useState } from 'react';
import { AppState, Note } from '../types';
import { PlusCircle, Search, Trash2, Calendar, BookOpen, FileText } from 'lucide-react';

interface NotesViewProps {
  state: AppState;
  onSaveNote: (note: Partial<Note>) => void;
  onDeleteNote: (id: string) => void;
}

export const NotesView: React.FC<NotesViewProps> = ({ state, onSaveNote, onDeleteNote }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formData, setFormData] = useState<Partial<Note>>({
    id: undefined,
    subject: '',
    date: new Date().toISOString().slice(0, 10),
    topic: '',
    content: ''
  });

  const notes = state.notes || [];
  
  const filteredNotes = notes.filter(n =>
    n.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
    n.topic.toLowerCase().includes(searchQuery.toLowerCase()) ||
    n.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.subject || !formData.date || !formData.topic || !formData.content) return;
    
    onSaveNote(formData);
    setFormData({
      id: undefined,
      subject: '',
      date: new Date().toISOString().slice(0, 10),
      topic: '',
      content: ''
    });
    setIsFormOpen(false);
  };

  const handleEdit = (note: Note) => {
    setFormData(note);
    setIsFormOpen(true);
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-2xl font-black text-slate-800 tracking-tight">Important Notes</h2>
        <button
          onClick={() => {
            setFormData({
              id: undefined,
              subject: '',
              date: new Date().toISOString().slice(0, 10),
              topic: '',
              content: ''
            });
            setIsFormOpen(!isFormOpen);
          }}
          className="flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold font-sm hover:bg-indigo-700 active:bg-indigo-800 transition-colors shadow-sm"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Add New Note</span>
        </button>
      </div>

      {isFormOpen && (
        <form onSubmit={handleSubmit} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200/60 flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Subject</label>
              <input
                type="text"
                required
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                placeholder="e.g. Mathematics"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Date</label>
              <input
                type="date"
                required
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Topic</label>
              <input
                type="text"
                required
                value={formData.topic}
                onChange={(e) => setFormData({ ...formData, topic: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                placeholder="e.g. Integration by parts"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Content</label>
              <textarea
                required
                rows={4}
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 resize-y"
                placeholder="Write your note down here..."
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl font-bold font-sm hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-bold font-sm hover:bg-indigo-700 transition-colors"
            >
              Save Note
            </button>
          </div>
        </form>
      )}

      {/* Search and List */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 overflow-hidden">
        <div className="p-4 border-b border-slate-200/60 bg-slate-50/50">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-slate-400" />
            </div>
            <input
              type="text"
              placeholder="Search by subject, topic or content..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 shadow-sm"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {notes.length === 0 ? (
          <div className="p-8 text-center bg-white">
            <div className="w-16 h-16 bg-slate-100 rounded-3xl flex items-center justify-center mx-auto mb-4 rotate-3">
              <FileText className="w-8 h-8 text-slate-400 -rotate-3" />
            </div>
            <p className="text-slate-500 text-sm font-medium">No notes available.</p>
            <p className="text-slate-400 text-xs mt-1">Add your first important note above.</p>
          </div>
        ) : filteredNotes.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-sm font-medium">
            No notes found matching your search.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredNotes.map((note) => (
              <div key={note.id} className="p-4 sm:p-5 hover:bg-slate-50/50 transition-colors group">
                <div className="flex justify-between items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 text-xs font-bold uppercase tracking-wider">
                        <BookOpen className="w-3.5 h-3.5" />
                        {note.subject}
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-500 text-xs font-medium">
                        <Calendar className="w-3.5 h-3.5" />
                        {note.date}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-800 mb-2 truncate">
                      {note.topic}
                    </h3>
                    <p className="text-sm text-slate-600 whitespace-pre-wrap break-words leading-relaxed">
                      {note.content}
                    </p>
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      onClick={() => handleEdit(note)}
                      className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                      title="Edit Note"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                    </button>
                    <button
                      onClick={() => onDeleteNote(note.id)}
                      className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                      title="Delete Note"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
