import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MaximizerProvider, useMaximizer } from './context/MaximizerContext';
import { AppShell } from './components/layout/AppShell';
import { SummaryView } from './components/dashboard/SummaryView';
import { TimetableView } from './components/timetable/TimetableView';
import { PlannerView } from './components/planner/PlannerView';
import { TasksView } from './components/tasks/TasksView';
import { SettingsView } from './components/settings/SettingsView';

const ActiveViewRenderer: React.FC = () => {
  const { activeTab } = useMaximizer();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={activeTab}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
      >
        {activeTab === 'summary' && <SummaryView />}
        {activeTab === 'timetable' && <TimetableView />}
        {activeTab === 'planner' && <PlannerView />}
        {activeTab === 'tasks' && <TasksView />}
        {activeTab === 'settings' && <SettingsView />}
      </motion.div>
    </AnimatePresence>
  );
};

export default function App() {
  return (
    <MaximizerProvider>
      <AppShell>
        <ActiveViewRenderer />
      </AppShell>
    </MaximizerProvider>
  );
}
