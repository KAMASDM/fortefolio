import { useEffect, useState } from "react";
import {
  Box,
  Button,
  ButtonBase,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
} from "@mui/material";
import SearchRounded from "@mui/icons-material/SearchRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import GroupRounded from "@mui/icons-material/GroupRounded";
import { listUsers } from "../../services/adminService";
import { ink, neu } from "../../design/tokens";
import { Card, EmptyNotice, ErrorNotice, LoadingRows, StatusChip, UserAvatar } from "./ui";
import { formatAgo, formatDate, formatNumber, useAsync } from "./adminUtils";

const PAGE = 25;
const columns = {
  md: "minmax(0, 2.4fr) minmax(0, 1fr) minmax(0, 1fr) 84px 84px 24px",
};
const headCell = { fontSize: "0.75rem", fontWeight: 700, color: ink[500], textTransform: "uppercase", letterSpacing: "0.04em" };
const cell = { fontSize: "0.875rem", color: ink[700] };

const UserRow = ({ user, onOpen }) => (
  <Box component="li" sx={{ listStyle: "none" }}>
    <ButtonBase
      onClick={() => onOpen(user.uid)}
      aria-label={`Open ${user.name || user.email || "account"}`}
      sx={{
        width: "100%",
        display: "grid",
        gridTemplateColumns: { xs: "minmax(0, 1fr) 24px", ...columns },
        alignItems: "center",
        columnGap: 2,
        rowGap: 0.75,
        textAlign: "left",
        px: { xs: 1.5, sm: 2 },
        py: 1.5,
        mb: 1.5,
        borderRadius: "20px",
        background: neu.face,
        boxShadow: neu.shadow.raisedSm,
        transition: "box-shadow .2s ease",
        "&:hover": { boxShadow: neu.shadow.raised },
        "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: 2 },
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, minWidth: 0 }}>
        <UserAvatar user={user} />
        <Box sx={{ minWidth: 0 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 0 }}>
            <Typography noWrap sx={{ fontWeight: 700, color: ink[900], fontSize: "0.9375rem" }}>
              {user.name || "No name"}
            </Typography>
            {user.isAdmin && <StatusChip tone="brand">Admin</StatusChip>}
            {user.disabled && <StatusChip tone="bad">Disabled</StatusChip>}
          </Box>
          <Typography noWrap sx={{ fontSize: "0.8125rem", color: ink[500] }}>
            {user.email || "No email"}
          </Typography>
        </Box>
      </Box>
      <ChevronRightRounded
        aria-hidden
        sx={{ color: ink[500], display: { xs: "block", md: "none" }, gridRow: { xs: "1 / span 2", md: "auto" }, gridColumn: { xs: 2 } }}
      />
      {/* Phones: one compact line. Wider screens: one value per column. */}
      <Typography sx={{ ...cell, display: { xs: "block", md: "none" }, gridColumn: 1, fontSize: "0.8125rem", color: ink[500] }}>
        Joined {formatDate(user.createdAt)} · Active {formatAgo(user.lastActive)} ·{" "}
        {user.resumeCount === null ? "–" : user.resumeCount} {user.resumeCount === 1 ? "resume" : "resumes"}
      </Typography>
      <Typography sx={{ ...cell, display: { xs: "none", md: "block" } }}>{formatDate(user.createdAt)}</Typography>
      <Typography sx={{ ...cell, display: { xs: "none", md: "block" } }}>{formatAgo(user.lastActive)}</Typography>
      <Typography sx={{ ...cell, display: { xs: "none", md: "block" }, fontWeight: 700, color: ink[900] }}>
        {user.resumeCount === null ? "–" : formatNumber(user.resumeCount)}
      </Typography>
      <Typography sx={{ ...cell, display: { xs: "none", md: "block" }, fontWeight: 700, color: ink[900] }}>
        {user.publishedCount === null ? "–" : formatNumber(user.publishedCount)}
      </Typography>
      <ChevronRightRounded aria-hidden sx={{ color: ink[500], display: { xs: "none", md: "block" } }} />
    </ButtonBase>
  </Box>
);

const UsersSection = ({ onOpenUser, refreshKey }) => {
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("newest");
  const [offset, setOffset] = useState(0);

  // Search as you type, without a request per keystroke.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(input.trim());
      setOffset(0);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [input]);

  const { data, error, loading, reload } = useAsync(
    () => listUsers({ query, sort, offset, limit: PAGE }),
    [query, sort, offset, refreshKey],
  );
  const users = data?.users || [];
  const total = data?.total || 0;
  const first = total ? offset + 1 : 0;
  const last = Math.min(offset + PAGE, total);

  return (
    <Card
      title="Registered users"
      subtitle={data ? `${formatNumber(total)} ${query ? "matching" : "in total"}` : "Everyone who has signed in"}
      headingId="users-heading"
    >
      <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap", mb: 2.5 }}>
        <TextField
          size="small"
          label="Search by name or email"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          sx={{ flex: "1 1 240px", maxWidth: 420 }}
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                {input ? (
                  <IconButton aria-label="Clear search" size="small" edge="end" onClick={() => setInput("")}>
                    <CloseRounded fontSize="small" />
                  </IconButton>
                ) : (
                  <SearchRounded fontSize="small" aria-hidden />
                )}
              </InputAdornment>
            ),
          }}
        />
        <FormControl size="small" sx={{ minWidth: 180 }}>
          <InputLabel id="users-sort-label">Sort by</InputLabel>
          <Select
            labelId="users-sort-label"
            label="Sort by"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setOffset(0);
            }}
          >
            <MenuItem value="newest">Newest first</MenuItem>
            <MenuItem value="active">Recently active</MenuItem>
            <MenuItem value="resumes">Most resumes</MenuItem>
            <MenuItem value="name">Name</MenuItem>
          </Select>
        </FormControl>
      </Box>

      {error && <ErrorNotice message={error} onRetry={() => reload()} sx={{ mb: 2 }} />}

      {!data && loading ? (
        <LoadingRows rows={6} height={64} label="Loading users" />
      ) : users.length ? (
        <>
          <Box
            aria-hidden
            sx={{ display: { xs: "none", md: "grid" }, gridTemplateColumns: columns.md, columnGap: 2, px: 2, pb: 1 }}
          >
            <Typography sx={headCell}>User</Typography>
            <Typography sx={headCell}>Joined</Typography>
            <Typography sx={headCell}>Last active</Typography>
            <Typography sx={headCell}>Resumes</Typography>
            <Typography sx={headCell}>Public</Typography>
            <span />
          </Box>
          <Box component="ul" aria-label="Users" sx={{ p: 0, m: 0, opacity: loading ? 0.6 : 1 }}>
            {users.map((user) => (
              <UserRow key={user.uid} user={user} onOpen={onOpenUser} />
            ))}
          </Box>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1.5, mt: 1 }}>
            <Typography role="status" sx={{ fontSize: "0.875rem", color: ink[500] }}>
              Showing {formatNumber(first)}–{formatNumber(last)} of {formatNumber(total)}
            </Typography>
            <Box sx={{ display: "flex", gap: 1 }}>
              <Button variant="outlined" disabled={offset === 0 || loading} onClick={() => setOffset(Math.max(0, offset - PAGE))}>
                Previous
              </Button>
              <Button variant="outlined" disabled={data?.nextOffset == null || loading} onClick={() => setOffset(data.nextOffset)}>
                Next
              </Button>
            </Box>
          </Box>
        </>
      ) : (
        !error && (
          <EmptyNotice icon={<GroupRounded />} title={query ? "No one matches that search" : "No users yet"}>
            {query ? "Check the spelling, or search by part of the email address." : "Accounts appear here after someone signs in."}
          </EmptyNotice>
        )
      )}
    </Card>
  );
};

export default UsersSection;
