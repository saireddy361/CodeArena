package com.psdp.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class UserListResponse {
    private Long id;
    private String fullName;
    private String email;
    private String role;
}
